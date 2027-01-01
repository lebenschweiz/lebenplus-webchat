"""Run after npm run build. Synthetic users/DB, all external browser requests blocked."""
import os, subprocess, time, sqlite3, hashlib, tempfile, urllib.request, datetime, pathlib
from playwright.sync_api import sync_playwright
repo=pathlib.Path(__file__).resolve().parents[1]
port=os.environ.get("LP_BANNER_PORT","4324"); base=f"http://127.0.0.1:{port}"
work=tempfile.mkdtemp(prefix="lp-banners-"); db=work+"/chat.db"
env={k:v for k,v in os.environ.items() if not any(x in k for x in ["BREVO","STRIPE","OPENAI","SMTP","RESEND","GOOGLE_CLIENT","RAILWAY_PUBLIC_DOMAIN","PREMIUM_EMAILS","LP_AI_"])}
env.update(CHAT_DB_PATH=db, APP_URL=base, PORT=port,NEXT_TELEMETRY_DISABLED="1",NO_PROXY="127.0.0.1,localhost",XDG_CACHE_HOME=work, LP_AI_ACCESS="members")
log=open(work+"/server.log","w"); proc=subprocess.Popen(["node","node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p",port],cwd=repo,env=env,stdout=log,stderr=log)
try:
  for i in range(60):
    try:
      with urllib.request.urlopen(base,timeout=2) as r: assert r.status==200
      break
    except Exception: time.sleep(.5)
  else: raise RuntimeError(open(work+"/server.log").read())
  configs=[("de",320,568,"community","dark"),("de",390,844,"community","dark"),("en",390,844,"community","light"),("ru",320,568,"klassisch","dark"),("de",1280,900,"klassisch","light")]
  labels={"de":("Tools","Jobs","Wohnungen","Ich akzeptiere"),"en":("Tools","Jobs","Apartments","I accept"),"ru":("Инструменты","Работа","Жильё","Принимаю")}
  with sync_playwright() as p:
    args={}
    if os.environ.get("PW_CHROMIUM_EXECUTABLE"):
       args=dict(executable_path=os.environ["PW_CHROMIUM_EXECUTABLE"],args=["--no-sandbox","--disable-dev-shm-usage","--disable-gpu","--no-zygote","--single-process"])
    for ix,(lang,width,height,style,theme) in enumerate(configs):
      b=p.chromium.launch(**args)
      uid=f"banner-{ix}"; token=f"local-banner-test-{ix}"
      with sqlite3.connect(db) as con:
        con.execute("insert into users(id,email,created_at) values(?,?,?)",(uid,f"{uid}@example.test",datetime.datetime.now(datetime.timezone.utc).isoformat()))
        con.execute("insert into auth_sessions(token_hash,user_id,expires_at) values(?,?,?)",(hashlib.sha256(token.encode()).hexdigest(),uid,int(time.time()*1000)+600000))
      c=b.new_context(viewport={"width":width,"height":height},screen={"width":width,"height":height},is_mobile=width<600,has_touch=width<600,device_scale_factor=1)
      c.route("**/*",lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
      c.add_cookies([{"name":"lp_lang","value":lang,"url":base}])
      c.add_init_script(f"try{{localStorage.setItem('lp-style','{style}');localStorage.setItem('lp-theme','{theme}')}}catch{{}}")
      page=c.new_page(); page.goto(base); page.locator("main section:nth-of-type(2) a").last.wait_for()
      assert c.request.post(base+"/api/chat",data={"buttonIndex":0}).status==401
      c.add_cookies([{"name":"lp_auth","value":token,"url":base}]); page.goto(base)
      def check(id):
        loc=page.locator(f'[data-topic-banner="{id}"]').last
        loc.wait_for(timeout=15000); loc.scroll_into_view_if_needed()
        img=loc.locator("img"); img.evaluate("(e)=>e.loading='eager'")
        page.wait_for_function("(img)=>img.complete && img.naturalWidth>0",arg=img.element_handle())
        rect=loc.bounding_box(); assert rect and rect["height"]>=70 and rect["height"]<=125, (id,rect)
        assert loc.evaluate("(e)=>e.scrollWidth<=e.clientWidth+1"),(id,"banner overflows")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert img.get_attribute("src").startswith("/bilder/")
        return loc
      check("menu")
      # Each real menu selection must still run through AGB and then show correct topic.
      tool,job,home,accept=labels[lang]
      for label,id in [(tool,"tools"),(job,"jobs"),(home,"housing")]:
        page.locator("#topics").get_by_text(label,exact=True).click()
        if page.get_by_role("dialog").count():
          page.get_by_role("button",name=accept,exact=True).click()
        check(id)
        if id=="tools":
          assert page.locator('#topics a[href*="/tools/"]').count()>=5
          page.screenshot(path=f"{work}/tools-{lang}-{width}-{style}-{theme}.png")
        page.locator("#goBack").click(); page.locator("#perspective-booking").wait_for()
      page.goto(base+"/assistent"); check("ai")
      assert page.locator("h2.lp-topic-title").count()==1
      page.screenshot(path=f"{work}/ai-{lang}-{width}-{style}-{theme}.png")
      print("PASS",lang,width,style,theme,"guest guard, main, tools, jobs, housing, AI, image loads and no overflow",flush=True)
      c.close(); b.close()
  print("Screenshots:",work)
finally:
  proc.terminate();proc.wait(timeout=10);log.close()
