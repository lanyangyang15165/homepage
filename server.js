const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||3000;
const DATA=path.join(__dirname,'data.json');
let db={passwordHash:null,site:{name:'睡到自然醒',sub:'不慌不忙，慢慢来。记录折腾免费资源和 AI 工具的日常。',about:'喜欢研究免费云服务、自动化和 AI 助手。信条：能自动化的就不手动，能免费的就不花钱。'},posts:[{id:'1',title:'You Have USDT, But You Can\'t Send It',url:'https://medium.com/@lanyangyang315/you-have-usdt-but-you-cant-send-it-3-ways-tokenpocket-fixes-the-gas-problem-c4b53e896be0',desc:'TokenPocket 文章',content:''}]};
try{db=JSON.parse(fs.readFileSync(DATA,'utf8'))}catch(e){}
const save=()=>fs.writeFileSync(DATA,JSON.stringify(db,null,2));
const hash=p=>crypto.createHash('sha256').update(p).digest('hex');
const sessions=new Set();
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function page(body,title){return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title||db.site.name+' · 个人主页')}</title><style>*{box-sizing:border-box}body{margin:0;font-family:system-ui,"PingFang SC","Microsoft YaHei",sans-serif;background:linear-gradient(160deg,#0f172a,#1e293b);color:#e2e8f0;min-height:100vh}main{max-width:760px;margin:0 auto;padding:56px 20px}h1{font-size:38px;margin:0 0 8px}.sub{color:#94a3b8;margin-bottom:36px}.card{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:20px 22px;margin-bottom:16px}.card h2{margin:0 0 8px;font-size:18px}.card p{margin:0;color:#cbd5e1;line-height:1.7;white-space:pre-wrap}a{color:#38bdf8;text-decoration:none}input,textarea{width:100%;padding:10px;margin:6px 0 14px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#e2e8f0}button,.btn{background:#0284c7;color:#fff;border:0;padding:9px 20px;border-radius:999px;cursor:pointer;font-size:14px;display:inline-block}.danger{background:#b91c1c}.ghost{background:rgba(255,255,255,.12)}footer{color:#64748b;font-size:13px;margin-top:40px;text-align:center}.row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}</style></head><body><main>${body}<footer>由豆豆部署 · 运行在 Cloady 免费档 · <a href="/admin">后台管理</a></footer></main></body></html>`}
function home(){return page(`<h1>${esc(db.site.name)}</h1><p class="sub">${esc(db.site.sub)}</p><div class="card"><h2>关于我</h2><p>${esc(db.site.about)}</p></div>${db.posts.map(p=>`<div class="card"><h2><a href="/post/${p.id}">${esc(p.title)}</a></h2><p>${esc(p.desc)}</p></div>`).join('')}`)}
function postPage(p){return page(`<p><a href="/">← 返回首页</a></p><h1 style="font-size:30px">${esc(p.title)}</h1><p class="sub">${esc(p.desc)}</p><div class="card"><p>${esc(p.content||'')}</p>${p.url?`<p style="margin-top:14px"><a href="${esc(p.url)}">原文链接 →</a></p>`:''}</div>`,p.title)}
function adminHome(msg=''){return page(`<h1>后台管理</h1><p class="sub">${esc(msg)}</p>
<div class="row"><a class="btn" href="/admin/new">＋ 新建帖子</a><a class="btn ghost" href="/">查看首页</a></div>
<h2 style="margin-top:32px">帖子 / 文章（${db.posts.length}）</h2>
${db.posts.map(p=>`<div class="card"><h2>${esc(p.title)}</h2><p>${esc(p.desc)}</p><div class="row" style="margin-top:12px"><a class="btn" href="/admin/edit/${p.id}">编辑</a><a class="btn ghost" href="/post/${p.id}">查看</a><form method="POST" action="/admin/delete/${p.id}" onsubmit="return confirm('删除这篇？')"><button class="danger">删除</button></form></div></div>`).join('')||'<p>暂无帖子</p>'}
<h2 style="margin-top:32px">站点设置</h2>
<form method="POST" action="/admin/site"><label>名字</label><input name="name" value="${esc(db.site.name)}"><label>副标题</label><input name="sub" value="${esc(db.site.sub)}"><label>关于我</label><textarea name="about" rows="3">${esc(db.site.about)}</textarea><button>保存站点设置</button></form>
<h2 style="margin-top:32px">修改后台密码</h2>
<form method="POST" action="/admin/password"><input type="password" name="password" placeholder="新密码（至少6位）" required><button>修改密码</button></form>`,'后台管理')}
function editForm(p){const isNew=!p;p=p||{id:'',title:'',url:'',desc:'',content:''};return page(`<h1>${isNew?'新建帖子':'编辑帖子'}</h1><form method="POST" action="${isNew?'/admin/new':'/admin/edit/'+p.id}">
<label>标题</label><input name="title" value="${esc(p.title)}" required>
<label>描述</label><input name="desc" value="${esc(p.desc)}">
<label>原文链接（可选）</label><input name="url" value="${esc(p.url)}">
<label>正文</label><textarea name="content" rows="14">${esc(p.content)}</textarea>
<div class="row"><button>保存发布</button><a class="btn ghost" href="/admin">返回列表</a></div></form>`,'编辑帖子')}
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://x');
 const cookie=req.headers.cookie||'';
 const authed=[...sessions].some(s=>cookie.includes('sid='+s));
 const send=(html,code=200,headers={})=>{res.writeHead(code,{'Content-Type':'text/html; charset=utf-8',...headers});res.end(html)};
 const redirect=to=>{res.writeHead(302,{Location:to});res.end()};
 let body='';req.on('data',c=>body+=c);req.on('end',()=>{
  const form=new URLSearchParams(body);
  if(url.pathname==='/api/posts'&&req.method==='POST'){
    if(!process.env.PUBLISH_TOKEN||req.headers.authorization!=='Bearer '+process.env.PUBLISH_TOKEN){res.writeHead(401,{'Content-Type':'application/json'});return res.end('{"error":"unauthorized"}');}
    try{const j=JSON.parse(body);const post={id:Date.now().toString(36),title:j.title||'无标题',desc:j.desc||'',url:j.url||'',content:j.content||''};db.posts.unshift(post);save();res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({ok:true,id:post.id}));}catch(e){res.writeHead(400,{'Content-Type':'application/json'});return res.end('{"error":"bad json"}');}
  }
  if(url.pathname==='/')return send(home());
  let m=url.pathname.match(/^\/post\/([\w-]+)$/);
  if(m){const p=db.posts.find(x=>x.id===m[1]);return p?send(postPage(p)):send(page('<p>帖子不存在</p>'),404);}
  if(url.pathname==='/admin'){
    if(!db.passwordHash)return send(page(`<h1>首次设置后台密码</h1><form method="POST" action="/admin/setup"><input type="password" name="password" placeholder="设置密码（至少6位）" required><button>设置并进入后台</button></form>`));
    if(!authed)return send(page(`<h1>后台登录</h1><form method="POST" action="/admin/login"><input type="password" name="password" placeholder="后台密码" required><button>登录</button></form>`));
    return send(adminHome());
  }
  if(url.pathname==='/admin/setup'&&req.method==='POST'&&!db.passwordHash){
    const p=form.get('password')||'';if(p.length<6)return send(page('<p>密码至少6位，<a href="/admin">返回</a></p>'));
    db.passwordHash=hash(p);save();const sid=crypto.randomBytes(16).toString('hex');sessions.add(sid);
    res.writeHead(302,{Location:'/admin','Set-Cookie':`sid=${sid}; Path=/; HttpOnly`});return res.end();
  }
  if(url.pathname==='/admin/login'&&req.method==='POST'){
    if(hash(form.get('password')||'')===db.passwordHash){const sid=crypto.randomBytes(16).toString('hex');sessions.add(sid);res.writeHead(302,{Location:'/admin','Set-Cookie':`sid=${sid}; Path=/; HttpOnly`});return res.end();}
    return send(page('<p>密码不对，<a href="/admin">重试</a></p>'),401);
  }
  if(url.pathname.startsWith('/admin/')){
    if(!authed)return redirect('/admin');
    if(url.pathname==='/admin/new'&&req.method==='GET')return send(editForm(null));
    if(url.pathname==='/admin/new'&&req.method==='POST'){db.posts.unshift({id:Date.now().toString(36),title:form.get('title')||'无标题',desc:form.get('desc')||'',url:form.get('url')||'',content:form.get('content')||''});save();return redirect('/admin');}
    m=url.pathname.match(/^\/admin\/edit\/([\w-]+)$/);
    if(m){const p=db.posts.find(x=>x.id===m[1]);if(!p)return send(page('<p>不存在</p>'),404);
      if(req.method==='GET')return send(editForm(p));
      p.title=form.get('title')||p.title;p.desc=form.get('desc')||'';p.url=form.get('url')||'';p.content=form.get('content')||'';save();return redirect('/admin');}
    m=url.pathname.match(/^\/admin\/delete\/([\w-]+)$/);
    if(m&&req.method==='POST'){db.posts=db.posts.filter(x=>x.id!==m[1]);save();return redirect('/admin');}
    if(url.pathname==='/admin/site'&&req.method==='POST'){db.site={name:form.get('name')||db.site.name,sub:form.get('sub')||'',about:form.get('about')||''};save();return redirect('/admin');}
    if(url.pathname==='/admin/password'&&req.method==='POST'){const p=form.get('password')||'';if(p.length>=6){db.passwordHash=hash(p);save();}return redirect('/admin');}
  }
  send(page('<p>404</p>'),404);
 });
});
server.listen(PORT,()=>console.log('listening',PORT));
