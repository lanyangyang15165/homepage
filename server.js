const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||3000;
const DATA=path.join(__dirname,'data.json');
let db={passwordHash:null,site:{name:'睡到自然醒',sub:'不慌不忙，慢慢来。记录折腾免费资源和 AI 工具的日常。',about:'喜欢研究免费云服务、自动化和 AI 助手。信条：能自动化的就不手动，能免费的就不花钱。'},posts:[{title:'You Have USDT, But You Can\'t Send It',url:'https://medium.com/@lanyangyang315/you-have-usdt-but-you-cant-send-it-3-ways-tokenpocket-fixes-the-gas-problem-c4b53e896be0',desc:'TokenPocket 文章'}]};
try{db=JSON.parse(fs.readFileSync(DATA,'utf8'))}catch(e){}
const save=()=>fs.writeFileSync(DATA,JSON.stringify(db,null,2));
const hash=p=>crypto.createHash('sha256').update(p).digest('hex');
const sessions=new Set();
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function page(body){return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(db.site.name)} · 个人主页</title><style>*{box-sizing:border-box}body{margin:0;font-family:system-ui,"PingFang SC","Microsoft YaHei",sans-serif;background:linear-gradient(160deg,#0f172a,#1e293b);color:#e2e8f0;min-height:100vh}main{max-width:720px;margin:0 auto;padding:64px 20px}h1{font-size:40px;margin:0 0 8px}.sub{color:#94a3b8;margin-bottom:40px}.card{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:20px 22px;margin-bottom:16px}.card h2{margin:0 0 8px;font-size:18px}.card p{margin:0;color:#cbd5e1;line-height:1.7}a{color:#38bdf8;text-decoration:none}input,textarea{width:100%;padding:10px;margin:6px 0 14px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#e2e8f0}button{background:#0284c7;color:#fff;border:0;padding:10px 22px;border-radius:999px;cursor:pointer;font-size:15px}footer{color:#64748b;font-size:13px;margin-top:40px;text-align:center}</style></head><body><main>${body}<footer>由豆豆部署 · 运行在 Cloady 免费档 · <a href="/admin">后台管理</a></footer></main></body></html>`}
function home(){return page(`<h1>${esc(db.site.name)}</h1><p class="sub">${esc(db.site.sub)}</p><div class="card"><h2>关于我</h2><p>${esc(db.site.about)}</p></div>${db.posts.map(p=>`<div class="card"><h2><a href="${esc(p.url)}">${esc(p.title)}</a></h2><p>${esc(p.desc)}</p></div>`).join('')}`)}
function adminForm(msg=''){return page(`<h1>后台管理</h1><p class="sub">${msg}</p><form method="POST" action="/admin/save">
<label>名字</label><input name="name" value="${esc(db.site.name)}">
<label>副标题</label><input name="sub" value="${esc(db.site.sub)}">
<label>关于我</label><textarea name="about" rows="3">${esc(db.site.about)}</textarea>
<h2>文章（每行一篇：标题 | 链接 | 描述）</h2>
<textarea name="posts" rows="8">${esc(db.posts.map(p=>[p.title,p.url,p.desc].join(' | ')).join('\n'))}</textarea>
<button>保存并发布</button></form>`)}
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://x');
 const cookie=req.headers.cookie||'';
 const authed=[...sessions].some(s=>cookie.includes('sid='+s));
 const send=(html,code=200,headers={})=>{res.writeHead(code,{'Content-Type':'text/html; charset=utf-8',...headers});res.end(html)};
 let body='';req.on('data',c=>body+=c);req.on('end',()=>{
  const form=new URLSearchParams(body);
  if(url.pathname==='/')return send(home());
  if(url.pathname==='/admin'){
    if(!db.passwordHash)return send(page(`<h1>首次设置后台密码</h1><p class="sub">设置后用它登录后台改文案、加文章。</p><form method="POST" action="/admin/setup"><input type="password" name="password" placeholder="设置密码（至少6位）" required><button>设置并进入后台</button></form>`));
    if(!authed)return send(page(`<h1>后台登录</h1><form method="POST" action="/admin/login"><input type="password" name="password" placeholder="后台密码" required><button>登录</button></form>`));
    return send(adminForm());
  }
  if(url.pathname==='/admin/setup'&&req.method==='POST'&&!db.passwordHash){
    const p=form.get('password')||'';if(p.length<6)return send(page('<p>密码至少6位，<a href="/admin">返回</a></p>'));
    db.passwordHash=hash(p);save();const sid=crypto.randomBytes(16).toString('hex');sessions.add(sid);
    return send(adminForm('密码已设置。'),200,{'Set-Cookie':`sid=${sid}; Path=/; HttpOnly`});
  }
  if(url.pathname==='/admin/login'&&req.method==='POST'){
    if(hash(form.get('password')||'')===db.passwordHash){const sid=crypto.randomBytes(16).toString('hex');sessions.add(sid);return send(adminForm(),200,{'Set-Cookie':`sid=${sid}; Path=/; HttpOnly`});}
    return send(page('<p>密码不对，<a href="/admin">重试</a></p>'),401);
  }
  if(url.pathname==='/admin/save'&&req.method==='POST'){
    if(!authed)return send(page('<p>请先<a href="/admin">登录</a></p>'),401);
    db.site={name:form.get('name')||db.site.name,sub:form.get('sub')||'',about:form.get('about')||''};
    db.posts=(form.get('posts')||'').split('\n').filter(l=>l.trim()).map(l=>{const[t,u,d]=l.split('|').map(s=>(s||'').trim());return{title:t,url:u||'#',desc:d||''}});
    save();return send(adminForm('已保存，首页已更新。'));
  }
  send(page('<p>404</p>'),404);
 });
});
server.listen(PORT,()=>console.log('listening',PORT));
