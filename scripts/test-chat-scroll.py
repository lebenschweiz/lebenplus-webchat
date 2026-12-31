"""Local browser regression: built Next app, isolated DB and mocked image fetch.
Run: npm run build; python3 scripts/test-chat-scroll.py (Playwright installed).
PW_CHROMIUM_EXECUTABLE is optional for environments with a custom headless binary.
No real login mail, booking, AI or other external request is sent.
"""
import os, subprocess, time, sqlite3, hashlib, tempfile, urllib.request, datetime, pathlib
from playwright.sync_api import sync_playwright

repo=pathlib.Path(os.environ.get("LP_SCROLL_REPO",str(pathlib.Path(__file__).resolve().parents[1])))
port=os.environ.get("LP_SCROLL_PORT","4323"); base="http://127.0.0.1:"+port
work=tempfile.mkdtemp(prefix="lp-scroll-smoke-"); db=work+"/chat.db"
env={k:v for k,v in os.environ.items() if not any(x in k for x in ["BREVO","STRIPE","OPENAI","SMTP","RESEND","GOOGLE_CLIENT","RAILWAY_PUBLIC_DOMAIN","PREMIUM_EMAILS"])}
env.update(CHAT_DB_PATH=db,APP_URL=base,PORT=port,NEXT_TELEMETRY_DISABLED="1",NO_PROXY="127.0.0.1,localhost",XDG_CACHE_HOME=work)
log=open(work+"/server.log","w"); proc=subprocess.Popen(["node","node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p",port],cwd=repo,env=env,stdout=log,stderr=log)
try:
    for i in range(60):
        try:
            with urllib.request.urlopen(base,timeout=2) as r: assert r.status==200
            break
        except Exception: time.sleep(.5)
    else: raise RuntimeError(open(work+"/server.log").read())
    token="local-scroll-test-token"
    with sqlite3.connect(db) as con:
        con.execute("insert into users(id,email,created_at) values(?,?,?)",("scroll","scroll@example.test",datetime.datetime.now(datetime.timezone.utc).isoformat()))
        con.execute("insert into auth_sessions(token_hash,user_id,expires_at) values(?,?,?)",(hashlib.sha256(token.encode()).hexdigest(),"scroll",int(time.time()*1000)+600000))
    with sync_playwright() as p:
        configs=[("de",320,568,"community","dark"),("en",390,844,"community","light"),("ru",320,568,"klassisch","dark"),("de",390,844,"klassisch","light")]
        for engine in ["webkit","chromium"]:
            for lang,width,height,style,theme in configs:
                args={}
                if engine=="chromium" and os.environ.get("PW_CHROMIUM_EXECUTABLE"):
                    args=dict(executable_path=os.environ["PW_CHROMIUM_EXECUTABLE"],args=["--no-sandbox","--disable-dev-shm-usage","--disable-gpu","--no-zygote","--single-process"])
                b=getattr(p,engine).launch(env=env,**args)
                c=b.new_context(**{**p.devices["iPhone SE"],"viewport":{"width":width,"height":height},"screen":{"width":width,"height":height},"device_scale_factor":1})
                def route(r):
                    if r.request.url.startswith(base):r.continue_()
                    elif "manybot-thumbnails" in r.request.url:r.fulfill(status=200,content_type="image/webp",path=repo/"public/bilder/schweiz/brienzersee.webp")
                    else:r.abort()
                c.route("**/*",route)
                c.add_cookies([{"name":"lp_lang","value":lang,"url":base}])
                c.add_init_script(f"try{{localStorage.setItem('lp-style','{style}');localStorage.setItem('lp-theme','{theme}')}}catch{{}}")
                page=c.new_page();page.goto(base)
                # Guest homepage must remain a normal scrolling document.
                page.locator("main section:nth-of-type(2) a").last.wait_for()
                page.evaluate("window.scrollTo(0,document.documentElement.scrollHeight)")
                page.wait_for_timeout(250)
                assert page.evaluate("Math.abs(document.documentElement.scrollHeight-innerHeight-scrollY)<3"),"guest bottom unreachable"
                assert page.locator("footer a").last.evaluate("(e)=>e.getBoundingClientRect().bottom<=innerHeight+2"),"guest footer clipped"
                assert page.locator("main section:nth-of-type(2) a").count()==4
                assert page.locator('a[href="https://lebenplus-community.ch/gespraech/"]').count()==1
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
                assert c.request.post(base+"/api/chat",data={"buttonIndex":0}).status==401
                c.add_cookies([{"name":"lp_auth","value":token,"url":base}]);page.goto(base)
                area=page.locator(".dialogue");page.locator("#topics button").last.wait_for()
                page.wait_for_timeout(1600)
                # Reproduce the former atBottom false->true feedback at 35px.
                maxscroll=area.evaluate("(e)=>e.scrollHeight-e.clientHeight")
                assert maxscroll>100,maxscroll
                area.evaluate("(e)=>e.scrollTop=e.scrollHeight-e.clientHeight-110");page.wait_for_timeout(300)
                goal=area.evaluate("(e)=>{const t=e.scrollHeight-e.clientHeight-35;e.scrollTop=t;return t}")
                page.wait_for_timeout(450)
                actual=area.evaluate("(e)=>e.scrollTop")
                assert abs(actual-goal)<3,(engine,"snap-back",goal,actual)
                area.evaluate("(e)=>e.scrollTop=e.scrollHeight");page.wait_for_timeout(300)
                assert area.evaluate("(e)=>e.scrollHeight-e.clientHeight-e.scrollTop")<2,"cannot reach chat bottom"
                last=page.locator("#topics button").last
                assert last.evaluate("(e)=>e.getBoundingClientRect().bottom<=e.closest('.dialogue').getBoundingClientRect().bottom+1"),"last answer clipped"
                assert page.locator(".compose a").last.evaluate("(e)=>e.getBoundingClientRect().bottom<=innerHeight+1"),"composer footer clipped"
                assert page.evaluate("scrollY===0 && document.documentElement.scrollWidth<=innerWidth"),"outer body moved or overflows"
                # Manual position remains stable even while crossing the threshold.
                area.evaluate("(e)=>e.scrollTop=Math.max(0,e.scrollTop-125)");page.wait_for_timeout(300)
                prev=area.evaluate("(e)=>e.scrollTop");page.wait_for_timeout(350);assert abs(area.evaluate("(e)=>e.scrollTop")-prev)<2
                page.locator("#journey button").last.click()
                page.wait_for_timeout(250);assert area.evaluate("(e)=>e.scrollHeight-e.clientHeight-e.scrollTop")<2
                page.screenshot(path=work+f"/bottom-{engine}-{lang}-{style}-{theme}.png")
                # Simulate iOS keyboard shrinking/panning visual viewport without changing layout.
                page.locator(".compose input").focus()
                page.evaluate("""()=>{ const v=visualViewport; Object.defineProperty(v,'height',{configurable:true,get:()=>Math.round(innerHeight*.62)});Object.defineProperty(v,'offsetTop',{configurable:true,get:()=>30});v.dispatchEvent(new Event('resize'));v.dispatchEvent(new Event('scroll')); }""")
                page.wait_for_timeout(250)
                rect=page.locator(".atlas").evaluate("(e)=>({top:e.getBoundingClientRect().top,height:e.getBoundingClientRect().height,expected:visualViewport.height})")
                assert abs(rect["height"]-rect["expected"])<=2 and abs(rect["top"]-30)<=3,rect
                assert page.locator(".compose input").evaluate("(e)=>e.getBoundingClientRect().bottom<=visualViewport.offsetTop+visualViewport.height+1"),"input obscured by simulated keyboard"
                area.evaluate("(e)=>e.scrollTop=e.scrollHeight");page.wait_for_timeout(200);assert area.evaluate("(e)=>e.scrollHeight-e.clientHeight-e.scrollTop")<2
                page.evaluate("()=>{delete visualViewport.height;delete visualViewport.offsetTop;visualViewport.dispatchEvent(new Event('resize'));document.activeElement.blur()}")
                page.wait_for_timeout(200)
                # Actual last control is clickable and still gated by explicit AGB.
                page.locator("#journey button").last.click();last.click()
                page.get_by_role("dialog").wait_for()
                page.get_by_role("button",name={"de":"Ich akzeptiere","en":"I accept","ru":"Принимаю"}[lang],exact=True).click()
                page.wait_for_timeout(1800)
                assert page.locator("#perspective-booking").count()==0,"last topic did not execute"
                page.locator("#goBack").click();page.locator("#perspective-booking").wait_for(timeout=10000)
                page.locator("#journey button").last.click();page.wait_for_timeout(250)
                assert area.evaluate("(e)=>e.scrollHeight-e.clientHeight-e.scrollTop")<2
                print("PASS",engine,lang,width,height,style,theme,f"target={goal}, actual={actual}; guest footer, last choice, AGB, back, composer, keyboard resize and no snap")
                c.close();b.close()
    print("Screenshots:",work)
finally:
    proc.terminate();proc.wait(timeout=10);log.close()
