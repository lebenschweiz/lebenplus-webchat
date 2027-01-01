"""Local browser regression: npm run build; python3 scripts/test-group-counts-browser.py.
Requires Playwright Chromium. PW_CHROMIUM_EXECUTABLE can point to a custom binary.
All users, posts and sessions are synthetic; no email, billing or AI calls.
"""
import datetime, hashlib, os, pathlib, sqlite3, subprocess, tempfile, time, urllib.request, urllib.error
from playwright.sync_api import sync_playwright

repo=pathlib.Path(__file__).resolve().parents[1]
port=os.environ.get("LP_GROUP_TEST_PORT","4328"); base="http://127.0.0.1:"+port
work=tempfile.mkdtemp(prefix="lp-group-counts-"); db=work+"/chat.db"
env={k:v for k,v in os.environ.items() if not any(x in k for x in ["BREVO","STRIPE","OPENAI","SMTP","RESEND","GOOGLE_CLIENT","RAILWAY_PUBLIC_DOMAIN","PREMIUM_EMAILS","ADMIN_EMAILS"])}
env.update(CHAT_DB_PATH=db,APP_URL=base,PORT=port,NEXT_TELEMETRY_DISABLED="1",NO_PROXY="127.0.0.1,localhost",XDG_CACHE_HOME=work,PREMIUM_EMAILS="vip@example.test",ADMIN_EMAILS="moderator@example.test")
log=open(work+"/server.log","w")
proc=subprocess.Popen(["node","node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p",port],cwd=repo,env=env,stdout=log,stderr=log)
expected={"jobs":2,"wohnen":1,"selbststaendige":0,"eltern":0,"lpg-core":0}
tokens={id:"test-"+id+"-session" for id in ["free","vip","writer","moderator"]}
try:
    for i in range(60):
        try:
            with urllib.request.urlopen(base+"/api/gruppen/teilnehmer",timeout=2): pass
        except urllib.error.HTTPError as e:
            if e.code==401: break
        except Exception: pass
        time.sleep(.5)
    else: raise RuntimeError(open(work+"/server.log").read())
    stamp=datetime.datetime.now(datetime.timezone.utc).isoformat()
    with sqlite3.connect(db) as con:
        for id in ["free","vip","writer","moderator","alice","bob","deleted"]:
            con.execute("INSERT INTO users(id,email,name,created_at) VALUES(?,?,?,?)",(id,id+"@example.test",id,stamp))
        for id,token in tokens.items():
            con.execute("INSERT INTO auth_sessions(token_hash,user_id,expires_at) VALUES(?,?,?)",(hashlib.sha256(token.encode()).hexdigest(),id,int(time.time()*1000)+600000))
        for slug,id,deleted in [("jobs","alice",0),("jobs","alice",0),("jobs","bob",0),("wohnen","alice",0),("jobs","deleted",1),("jobs","orphan",0)]:
            con.execute("INSERT INTO group_messages(group_slug,user_id,author,text,created_at,deleted) VALUES(?,?,?,?,?,?)",(slug,id,id,"Synthetic existing message",stamp,deleted))
    with sync_playwright() as p:
        opts=dict(env=env)
        if os.environ.get("PW_CHROMIUM_EXECUTABLE"):
            opts.update(executable_path=os.environ["PW_CHROMIUM_EXECUTABLE"],args=["--no-sandbox","--disable-dev-shm-usage","--disable-gpu","--no-zygote","--single-process"])
        for lang,width,height,style,theme,identity in [("de",1280,900,"community","dark","free"),("de",390,844,"community","light","vip"),("en",320,568,"klassisch","dark","free"),("ru",390,844,"klassisch","light","vip")]:
            b=p.chromium.launch(**opts)
            c=b.new_context(viewport={"width":width,"height":height},device_scale_factor=1)
            c.route("**/*",lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
            c.add_cookies([{"name":"lp_lang","value":lang,"url":base}])
            c.add_init_script(f"try{{localStorage.setItem('lp-style','{style}');localStorage.setItem('lp-theme','{theme}')}}catch{{}}")
            assert c.request.get(base+"/api/gruppen/teilnehmer").status==401
            anon=c.request.get(base+"/gruppen",max_redirects=0);assert anon.status==307 and "/login" in anon.headers["location"]
            # Each isolated browser gets a new valid session; logout in an earlier
            # test must revoke its token instead of being reused.
            token=f"{tokens[identity]}-{lang}-{width}"
            with sqlite3.connect(db) as con:
                con.execute("INSERT INTO auth_sessions(token_hash,user_id,expires_at) VALUES(?,?,?)",(hashlib.sha256(token.encode()).hexdigest(),identity,int(time.time()*1000)+600000))
            c.add_cookies([{"name":"lp_auth","value":token,"url":base}])
            page=c.new_page();page.goto(base+"/gruppen")
            def counts_ui():
                return dict(page.locator("a[href^='/gruppen/']").evaluate_all("(nodes)=>nodes.map(n=>[n.getAttribute('href').split('/').pop(),Number(n.querySelector('[data-participant-count]').getAttribute('data-participant-count'))])"))
            page.locator("[data-participant-count]").last.wait_for()
            assert counts_ui()==expected
            assert c.request.get(base+"/api/gruppen/teilnehmer").json()=={"counts":expected}
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            if lang=="de":
                assert "2 Personen haben mitgeschrieben" in page.locator("a[href='/gruppen/jobs']").inner_text()
                assert "1 Person hat mitgeschrieben" in page.locator("a[href='/gruppen/wohnen']").inner_text()
            assert page.locator("a[href='/gruppen/wohnen']").get_by_text({"de":"mit Abo","en":"with subscription","ru":"по подписке"}[lang],exact=True).count()==(0 if identity=="vip" else 1)
            page.screenshot(path=work+f"/overview-{lang}-{width}-{style}-{theme}.png",full_page=True)
            # Read-only browsing doesn't change the tally, and group access still follows Premium.
            premium=c.request.get(base+"/gruppen/wohnen")
            assert premium.status==200
            if identity=="free":
                assert c.request.post(base+"/api/gruppen/wohnen/nachrichten",data={"text":"blocked test"}).status==403
            assert c.request.get(base+"/api/gruppen/teilnehmer").json()=={"counts":expected}
            if width==1280:
                writer=p.request.new_context(extra_http_headers={"Cookie":"lp_auth="+tokens["writer"]})
                # Actual message route in a second synthetic account: no page reload.
                first=writer.post(base+"/api/gruppen/jobs/nachrichten",data={"text":"Synthetic contribution one"})
                assert first.status==200,first.text()
                first_id=first.json()["message"]["id"]
                page.wait_for_function("document.querySelector('a[href=\"/gruppen/jobs\"] [data-participant-count]').getAttribute('data-participant-count')==='3'",timeout=16000)
                assert counts_ui()=={**expected,"jobs":3}
                time.sleep(1.1)
                second=writer.post(base+"/api/gruppen/jobs/nachrichten",data={"text":"Synthetic contribution two"})
                assert second.status==200,second.text()
                second_id=second.json()["message"]["id"]
                assert writer.get(base+"/api/gruppen/teilnehmer").json()["counts"]["jobs"]==3
                assert writer.delete(base+f"/api/gruppen/jobs/nachrichten/{first_id}").status==200
                assert writer.get(base+"/api/gruppen/teilnehmer").json()["counts"]["jobs"]==3
                assert writer.delete(base+f"/api/gruppen/jobs/nachrichten/{second_id}").status==200
                # Focus refresh reads the new persisted number immediately.
                page.evaluate("window.dispatchEvent(new Event('focus'))")
                page.wait_for_function("document.querySelector('a[href=\"/gruppen/jobs\"] [data-participant-count]').getAttribute('data-participant-count')==='2'",timeout=16000)
                assert counts_ui()==expected
                writer.dispose()
                print("PASS persisted actual post -> live count 2→3; duplicate author not inflated; delete last visible post ->2 (without reload)")
            assert c.request.post(base+"/api/auth/logout",max_redirects=0).status==303
            assert c.request.get(base+"/api/gruppen/teilnehmer").status==401
            print("PASS",lang,width,height,style,theme,identity,"exact counts",expected,"auth/Premium preserved, no overflow")
            c.close();b.close()
    print("Screenshots:",work)
finally:
    proc.terminate();proc.wait(timeout=10);log.close()
