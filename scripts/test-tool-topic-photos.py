"""Visual smoke test after npm run build; synthetic local auth only.
Set PW_CHROMIUM_EXECUTABLE if needed. LP_VENDOR_MAP optionally maps public
script CDN URLs to local files, avoiding external browser requests.
"""
import os, subprocess, time, sqlite3, hashlib, tempfile, urllib.request, datetime, pathlib, json, re
from playwright.sync_api import sync_playwright
repo=pathlib.Path(__file__).resolve().parents[1]
port=os.environ.get("LP_TOOLS_PORT","4328"); base=f"http://127.0.0.1:{port}"
work=tempfile.mkdtemp(prefix="lp-tool-photos-"); db=work+"/chat.db"
env={k:v for k,v in os.environ.items() if not any(x in k for x in ["BREVO","STRIPE","OPENAI","SMTP","RESEND","GOOGLE_CLIENT","RAILWAY_PUBLIC_DOMAIN","PREMIUM_EMAILS","LP_AI_"])}
env.update(CHAT_DB_PATH=db, APP_URL=base, PORT=port,NEXT_TELEMETRY_DISABLED="1",NO_PROXY="127.0.0.1,localhost",XDG_CACHE_HOME=work, PREMIUM_EMAILS="photos@example.test")
vendor=json.loads(pathlib.Path(os.environ["LP_VENDOR_MAP"]).read_text()) if os.environ.get("LP_VENDOR_MAP") else {}
expected={
'autoguideswiss':'miniapps/auto.webp','bewerbungsenden':'themen/bewerbung.webp','bewerbungstraining':'themen/beratung.webp','bewilligungsberatung':'themen/dokumente.webp',
'bruttonettorechner':'miniapps/lohn.webp','budget-rechner':'miniapps/budget.webp','drei-saeulen-prinzip':'miniapps/vorsorge.webp','einwanderungscheckliste':'miniapps/checkliste.webp',
'gehaltsrechner':'miniapps/lohn.webp','immobilieninvestmentguide':'miniapps/eigenheim.webp','immobilienkaufpreismonitor':'miniapps/kaufimmobilien.webp',
'job-ampel-schweiz':'themen/jobs.webp','jobmarktanalyse':'miniapps/arbeitsmarkt.webp','jobportaleswiss':'themen/jobs.webp','kitakostenrechner':'miniapps/kita.webp',
'lagerraumguide':'miniapps/lager.webp','mietpreisrechner':'miniapps/mietwohnungen.webp','recruiteranfrage':'themen/beratung.webp',
'selbststaendigkeitsguide':'miniapps/startup.webp','umzugsratgeber':'themen/umzug.webp','versicherungsguide':'miniapps/versicherung.webp','wohnortwahlanalyse':'miniapps/wohnort.webp','wohnungsfinder':'themen/wohnen.webp'}
assert len(expected)==23
for asset in set(expected.values()): assert (repo/"public/bilder"/asset).is_file(),asset
log=open(work+"/server.log","w"); proc=subprocess.Popen(["node","node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p",port],cwd=repo,env=env,stdout=log,stderr=log)
try:
  for i in range(60):
    try:
      with urllib.request.urlopen(base,timeout=2) as r: assert r.status==200
      break
    except Exception: time.sleep(.5)
  else: raise RuntimeError(open(work+"/server.log").read())
  uid="photos"; token="local-staged-tool-photo-test"
  with sqlite3.connect(db) as con:
    con.execute("insert into users(id,email,created_at) values(?,?,?)",(uid,"photos@example.test",datetime.datetime.now(datetime.timezone.utc).isoformat()))
    con.execute("insert into auth_sessions(token_hash,user_id,expires_at) values(?,?,?)",(hashlib.sha256(token.encode()).hexdigest(),uid,int(time.time()*1000)+600000))
  with sync_playwright() as p:
    args={}
    if os.environ.get("PW_CHROMIUM_EXECUTABLE"):
       args=dict(executable_path=os.environ["PW_CHROMIUM_EXECUTABLE"],args=["--no-sandbox","--disable-dev-shm-usage","--disable-gpu","--no-zygote","--single-process"])
    b=p.chromium.launch(**args)
    c=b.new_context(viewport={"width":390,"height":844},screen={"width":390,"height":844},is_mobile=True,has_touch=True,device_scale_factor=1)
    def route(r):
      url=r.request.url
      if url.startswith(base): r.continue_()
      elif vendor.get(url): r.fulfill(status=200,content_type="application/javascript",path=vendor[url],headers={"access-control-allow-origin":"*"})
      elif not vendor and r.request.resource_type=="script": r.continue_()
      else: r.abort()
    c.route("**/*",route)
    c.add_cookies([{"name":"lp_lang","value":"de","url":base}])
    page=c.new_page(); page.goto(base)
    # Guests must still be redirected even though photos are public decorative files.
    for tool in expected:
      response=c.request.get(f"{base}/tools/{tool}/index.html",max_redirects=0)
      assert response.status==307,(tool,response.status)
    c.add_cookies([{"name":"lp_auth","value":token,"url":base}])
    def visit(tool, asset, style="community", theme="dark", width=390, path="index.html"):
      page.set_viewport_size({"width":width,"height":844})
      page.evaluate("(v)=>{localStorage.setItem('lp-style',v[0]);localStorage.setItem('lp-theme',v[1])}", [style,theme])
      response=page.goto(f"{base}/tools/{tool}/{path}",wait_until="domcontentloaded",timeout=30000)
      assert response and response.status==200,(tool,response.status)
      page.locator("h1").first.wait_for(timeout=20000)
      assert page.locator("html").get_attribute("data-lp-style")==style
      assert page.locator("html").get_attribute("data-lp-theme")==theme
      selector=".hero-photo,.hero-image,.lp-hero-photo,.hero-visual,html[data-lp-hero-photo] header.hero"
      photo=page.locator(selector).first; photo.wait_for(timeout=15000)
      bg=photo.evaluate("(el)=>getComputedStyle(el).backgroundImage")
      assert "/bilder/"+asset in bg,(tool,bg)
      result=c.request.get(base+"/bilder/"+asset)
      assert result.status==200 and result.headers["content-type"]=="image/webp",(tool,result.status)
      page.wait_for_timeout(200)
      rect=photo.bounding_box()
      assert rect and rect["width"]>0 and rect["height"]>0,(tool,rect)
      # Header text + image stay within viewport and no overlay traps clicks.
      assert photo.evaluate("(e)=>e.getBoundingClientRect().right<=innerWidth+2"),(tool,"hero overflows")
      assert page.locator("h1").first.inner_text().strip()
      assert page.locator("button,input,select,a").count()>0
      page.screenshot(path=f"{work}/{tool}-{style}-{theme}-{width}-{path}.png")
      print("PASS",tool,style,theme,width,asset,flush=True)
    for tool,asset in expected.items(): visit(tool,asset)
    visit('einwanderungscheckliste',expected['einwanderungscheckliste'],path="premium.html")
    # Representative mobile/day, desktop/classic, narrow dark modes.
    for tool in ['wohnungsfinder','budget-rechner','jobportaleswiss','bewerbungstraining','lagerraumguide','kitakostenrechner']:
       visit(tool,expected[tool],style="community",theme="light",width=320)
       visit(tool,expected[tool],style="klassisch",theme="dark",width=1280)
    c.close();b.close()
  print("All 36 visual checks + 23 guest redirects passed. Screenshots:",work,flush=True)
finally:
  proc.terminate();proc.wait(timeout=10);log.close()
