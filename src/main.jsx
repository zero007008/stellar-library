import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Search, BookOpen, Compass, Bookmark, Library, Sparkles, ArrowUpRight, Heart, Eye, Download, Menu, X, LogIn, ChevronRight, Clock3, ShieldCheck, Share2 } from 'lucide-react';
import { isSupabaseConfigured, supabase, signInWithGoogle, sendEmailOtp, verifyEmailOtp } from './lib/supabase.js';
import { saveBookOffline, getOfflineBook } from './lib/offline.js';
const BookReader = lazy(() => import('./reader.jsx'));
const AdminPanel = lazy(() => import('./admin.jsx'));
import Bookshelf3D from './Bookshelf3D.jsx';
import './style.css';

const initialBooks = [
  { id:'b1', title:'The Art of Thinking Clearly', author:'Rolf Dobelli', category:'Psychology', year:2013, pages:336, summary:'A practical guide to recognising common cognitive errors and making clearer decisions.', aiSummary:'Dobelli explores the mental shortcuts that distort judgement, from confirmation bias to social proof. The central lesson: build habits that slow down impulsive conclusions.', cover:'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600&q=85', format:'EPUB', views:1240, likes:86 },
  { id:'b2', title:'A Brief History of Time', author:'Stephen Hawking', category:'Science', year:1988, pages:212, summary:'An accessible journey through the universe, time, black holes and the origins of everything.', aiSummary:'Hawking introduces the big questions of cosmology: the shape of the universe, the nature of time, black holes and a possible unified theory of physics.', cover:'https://images.unsplash.com/photo-1519682337058-a94d519337bc?w=600&q=85', format:'PDF', views:980, likes:72 },
  { id:'b3', title:'The Little Prince', author:'Antoine de Saint-Exupéry', category:'Fiction', year:1943, pages:96, summary:'A poetic fable about friendship, love, loneliness and seeing with the heart.', aiSummary:'Through a child traveller’s encounters, this novella questions adult priorities and celebrates curiosity, care and meaningful connection.', cover:'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=600&q=85', format:'EPUB', views:2100, likes:190 },
  { id:'b4', title:'Atomic Habits', author:'James Clear', category:'Self Development', year:2018, pages:320, summary:'A system for building good habits, breaking bad ones and improving through small changes.', aiSummary:'Tiny repeated behaviours compound over time. Clear explains how identity, environment and a four-step habit loop shape lasting behaviour change.', cover:'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=600&q=85', format:'PDF', views:1870, likes:143 },
  { id:'b5', title:'The Alchemist', author:'Paulo Coelho', category:'Fiction', year:1988, pages:208, summary:'A shepherd follows a recurring dream and discovers the meaning of his personal journey.', aiSummary:'A philosophical adventure about listening to one’s purpose, accepting uncertainty and recognising that the journey changes the seeker.', cover:'https://images.unsplash.com/photo-1516979187457-637abb4f9353?w=600&q=85', format:'EPUB', views:1530, likes:121 },
  { id:'b6', title:'The Psychology of Money', author:'Morgan Housel', category:'Finance', year:2020, pages:256, summary:'Timeless lessons on wealth, greed, risk and how behaviour shapes financial outcomes.', aiSummary:'Financial success depends less on technical knowledge than on behaviour, patience, humility and understanding the role of luck and risk.', cover:'https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=600&q=85', format:'PDF', views:1420, likes:104 }
];
const categories = ['All books','Science','Psychology','Self Development','Finance','Fiction','Technology','History','Biography'];

function App() {
  const [books,setBooks] = useState(initialBooks);
  const [query,setQuery] = useState('');
  const [category,setCategory] = useState('All books');
  const [activeTab,setActiveTab] = useState('Discover');
  const [selected,setSelected] = useState(null);
  const [viewMode,setViewMode] = useState('shelf');
  const [readerBook,setReaderBook] = useState(null);
  const [authOpen,setAuthOpen] = useState(false);
  const [email,setEmail] = useState('');
  const [otp,setOtp] = useState('');
  const [otpSent,setOtpSent] = useState(false);
  const [user,setUser] = useState(null);
  const [notice,setNotice] = useState('');
  const [offlineIds,setOfflineIds] = useState([]);
  const [liked,setLiked] = useState([]);
  const [mobileMenu,setMobileMenu] = useState(false);
  const filtered = useMemo(()=>books.filter(b=>(category==='All books'||b.category===category)&&[b.title,b.author,b.category].join(' ').toLowerCase().includes(query.toLowerCase())),[books,category,query]);
  const [catalogResults,setCatalogResults] = useState([]);
  const [catalogLoading,setCatalogLoading] = useState(false);
  const isAdmin = user?.app_metadata?.role === 'admin';

  async function searchExternalCatalog(){
    if(!query.trim()) { setNotice('Enter a title, author or topic first.'); return; }
    setCatalogLoading(true);
    try {
      const url = new URL('https://openlibrary.org/search.json');
      url.searchParams.set('q', query.trim() + ' language:my');
      url.searchParams.set('limit', '12');
      url.searchParams.set('fields', 'key,title,author_name,first_publish_year,cover_i,subject,language');
      const response = await fetch(url.toString());
      if(!response.ok) throw new Error('Open Library request failed');
      const data = await response.json();
      const docs=(data.docs || []).map((item, index) => ({
        id: 'catalog-' + (item.key || index), externalId: item.key || '',
        source:'openlibrary',sourceUrl:item.key?'https://openlibrary.org'+item.key:'',
        title: item.title || 'Untitled', author: item.author_name?.[0] || 'Unknown author',
        category: item.subject?.[0] || 'Myanmar literature', year: item.first_publish_year || null,
        cover: item.cover_i ? 'https://covers.openlibrary.org/b/id/' + item.cover_i + '-L.jpg' : ''
      }));
      setCatalogResults(docs);
      setNotice(docs.length ? 'Open Library Myanmar-language search completed.' : 'No Myanmar-language matches found. Try Myanmar Books or the National Library catalogue.');
    } catch(error) { setNotice(error.message || 'External catalog is unavailable.'); }
    finally { setCatalogLoading(false); }
  }

  async function searchMyanmarCatalog(){
    if(!query.trim()) { setNotice('မြန်မာစာအုပ် ရှာရန် ခေါင်းစဉ် သို့မဟုတ် စာရေးသူ ရိုက်ထည့်ပါ။'); return; }
    setCatalogLoading(true);
    try {
      const response=await fetch('/api/myanmar-books?action=books&q='+encodeURIComponent(query.trim())+'&per_page=20');
      const payload=await response.json();
      if(!response.ok) throw new Error(payload.error || 'Myanmar Books API is not configured.');
      const docs=(payload.data||[]).map(item=>({
        id:'setlive-'+item.id,externalId:String(item.id),source:'setlive',
        sourceUrl:'https://setlive.myanmarnode.com/en/api-docs',
        title:item.title_my||item.title||'အမည်မသိစာအုပ်',
        originalTitle:item.title||'',author:item.author||'စာရေးသူ မသိရှိ',
        category:item.categories?.[0]?.name_my||item.categories?.[0]?.name_en||'မြန်မာစာပေ',
        year:item.published_at?new Date(item.published_at).getFullYear():null,
        cover:item.cover_url||'',description:item.description||'',
        format:item.format||'',readerStatus:item.reader_status||'unknown',
        pages:item.page_count||null
      }));
      setCatalogResults(docs);
      setNotice(docs.length?'SetLive မြန်မာစာအုပ်စာရင်း ရရှိပါပြီ။':'ရှာဖွေမှုနဲ့ ကိုက်ညီတဲ့ စာအုပ်မတွေ့ပါ။');
    } catch(error) {
      setCatalogResults([]);
      setNotice((error.message||'Myanmar Books API unavailable.')+' National Library catalogue ကိုလည်း စမ်းရှာနိုင်ပါတယ်။');
    } finally { setCatalogLoading(false); }
  }

  async function importCatalogBook(book){
    if(!isAdmin) { setNotice('Only library administrators can add books.'); return; }
    if(!supabase) { setNotice('Connect the database before importing books.'); return; }
    const {error} = await supabase.from('books').insert({
      title: book.originalTitle || book.title, author: book.author, category: book.category,
      published_year: book.year, external_source: book.source || 'openlibrary',
      external_id: book.externalId, status: 'draft'
    });
    if(error) { setNotice(error.message); return; }
    setCatalogResults(items => items.filter(item => item.id !== book.id));
    setNotice('Book metadata imported as a draft. Add a licensed PDF or EPUB before publishing.');
  }

  useEffect(()=>{
    if (!supabase) return;
    supabase.auth.getSession().then(({data})=>setUser(data.session?.user||null));
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>setUser(session?.user||null));
    return ()=>subscription.unsubscribe();
  },[]);
  useEffect(()=>{
    let active=true;
    if(!supabase) return ()=>{active=false;};
    supabase.from('books').select('*').eq('status','published').order('created_at',{ascending:false}).then(async ({data,error})=>{
      if(!active||error||!data) return;
      const [likeRows,viewRows]=await Promise.all([
        supabase.from('book_likes').select('book_id'),
        supabase.from('book_views').select('book_id')
      ]);
      const likeCounts={};(likeRows.data||[]).forEach(row=>{likeCounts[row.book_id]=(likeCounts[row.book_id]||0)+1;});
      const viewCounts={};(viewRows.data||[]).forEach(row=>{viewCounts[row.book_id]=(viewCounts[row.book_id]||0)+1;});
      const liveBooks=data.map(book=>({
        id:book.id,title:book.title,author:book.author,category:book.category,
        year:book.published_year,pages:0,summary:book.editor_summary||book.description||'',
        aiSummary:book.ai_summary||'',cover:book.cover_path?supabase.storage.from('blog-images').getPublicUrl(book.cover_path).data.publicUrl:'',
        format:book.pdf_path?'PDF':'EPUB',pdf_path:book.pdf_path,epub_path:book.epub_path,
        views:viewCounts[book.id]||0,likes:likeCounts[book.id]||0
      }));
      setBooks(current=>[...liveBooks,...current.filter(item=>!liveBooks.some(live=>live.id===item.id))]);
    });
    return ()=>{active=false;};
  },[]);
  useEffect(()=>{ if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(()=>{}); },[]);
  useEffect(()=>{ if(notice){const t=setTimeout(()=>setNotice(''),3600);return()=>clearTimeout(t);} },[notice]);
  useEffect(()=>{
    if(!supabase||!user) return;
    supabase.from('book_likes').select('book_id').eq('user_id',user.id).then(({data,error})=>{
      if(!error&&data) setLiked(data.map(row=>row.book_id));
    });
  },[user]);
  useEffect(()=>{
    const sharedId=new URLSearchParams(window.location.search).get('book');
    if(!sharedId) return;
    const match=books.find(book=>book.id===sharedId);
    if(match){setSelected(match);window.history.replaceState({},'',window.location.pathname);}
  },[books]);

  async function resolveBookFile(book, requestedFormat){
    const format=(requestedFormat||(book.pdf_path?'PDF':'EPUB')).toUpperCase();
    const path=format==='PDF'?book.pdf_path:book.epub_path;
    if(!navigator.onLine) return {...book,format};
    if(!supabase||!path) return {...book,format};
    const {data,error}=await supabase.storage.from('book-files').createSignedUrl(path,3600);
    if(error) throw error;
    return {...book,fileUrl:data.signedUrl,format};
  }
  async function downloadBook(book, requestedFormat){
    try {
      const downloadable=await resolveBookFile(book,requestedFormat);
      if (!downloadable.fileUrl) { setNotice('This format has no uploaded reading file yet.'); return; }
      await saveBookOffline(book.id,downloadable.fileUrl,book.title,downloadable.format);
      setOfflineIds(ids=>ids.includes(book.id)?ids:[...ids,book.id]);
      setNotice('Saved for offline reading.');
    } catch(e){setNotice(e.message||'Download failed.');}
  }
  async function openBook(book){
    setSelected(book);
    if(supabase && user && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(book.id)){
      const {error}=await supabase.from('book_views').insert({book_id:book.id});
      if(!error) setBooks(items=>items.map(item=>item.id===book.id?{...item,views:item.views+1}:item));
    }
    if(navigator.onLine===false){
      const saved=await getOfflineBook(book.id,book.pdf_path?'PDF':'EPUB').catch(()=>null);
      if(!saved) setNotice('This book is not downloaded for offline reading yet.');
    }
  }
  async function handleLike(book){
    if(!supabase||!user){setNotice('Sign in to like and save your reading activity.');return;}
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(book.id)){setNotice('This sample title is not connected to the live catalogue yet.');return;}
    const alreadyLiked=liked.includes(book.id);
    const result=alreadyLiked
      ? await supabase.from('book_likes').delete().eq('book_id',book.id).eq('user_id',user.id)
      : await supabase.from('book_likes').insert({book_id:book.id,user_id:user.id});
    if(result.error){setNotice(result.error.message);return;}
    setLiked(old=>alreadyLiked?old.filter(id=>id!==book.id):[...old,book.id]);
    setBooks(old=>old.map(b=>b.id===book.id?{...b,likes:Math.max(0,b.likes+(alreadyLiked?-1:1))}:b));
  }
  async function shareBook(book){
    const url=window.location.origin+'/?book='+encodeURIComponent(book.id);
    try{
      if(navigator.share) await navigator.share({title:book.title,text:'Discover this title in Stellar Library.',url});
      else {await navigator.clipboard.writeText(url);setNotice('Book link copied. Share it with another reader.');}
    }catch(error){if(error.name!=='AbortError')setNotice('Could not share this link.');}
  }
  async function handleOtp(){
    try{const {error}=await sendEmailOtp(email);if(error)throw error;setOtpSent(true);setNotice('A sign-in code has been sent to your email.');}
    catch(e){setNotice(e.message||'Email sign-in is not configured yet.');}
  }
  async function handleVerify(){
    try{const {error}=await verifyEmailOtp(email,otp);if(error)throw error;setAuthOpen(false);setNotice('Signed in successfully.');}
    catch(e){setNotice(e.message||'Could not verify the code.');}
  }
  async function handleGoogle(){
    try{const {error}=await signInWithGoogle();if(error)throw error;}
    catch(e){setNotice(e.message||'Google sign-in is not configured yet.');}
  }

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#" onClick={()=>{setActiveTab('Discover');setSelected(null);}}><span className="brand-mark"><Library size={19}/></span><span>stellar<span className="brand-light">library</span><i>.</i></span></a>
      <nav className="desktop-nav">{['Discover','Categories','Reading list','About',...(user?.app_metadata?.role==='admin'?['Admin']:[])].map(t=><button className={activeTab===t?'nav-link active':'nav-link'} onClick={()=>{setActiveTab(t);setSelected(null);}} key={t}>{t}</button>)}</nav>
      <div className="top-actions"><button className="icon-btn mobile-toggle" onClick={()=>setMobileMenu(!mobileMenu)} aria-label="Menu"><Menu size={20}/></button><button className="login-btn" onClick={()=>setAuthOpen(true)}>{user?<><span className="avatar">{(user.email||'U')[0].toUpperCase()}</span> Account</>:<><LogIn size={16}/> Sign in</>}</button></div>
    </header>
    {mobileMenu&&<div className="mobile-menu">{['Discover','Categories','Reading list','About',...(user?.app_metadata?.role==='admin'?['Admin']:[])].map(t=><button key={t} onClick={()=>{setActiveTab(t);setMobileMenu(false);}}>{t}</button>)}</div>}
    <main>
      {selected ? <section className="reader-view"><button className="back-link" onClick={()=>setSelected(null)}>← Back to library</button><div className="reader-card"><img src={selected.cover} alt="" /><div><span className="eyebrow">{selected.category} · {selected.year}</span><h1>{selected.title}</h1><p className="reader-author">by {selected.author}</p><div className="summary-block"><span className="eyebrow">EDITOR'S SUMMARY</span><p>{selected.summary}</p></div><div className="summary-block ai"><span className="eyebrow"><Sparkles size={13}/> AI SUMMARY</span><p>{selected.aiSummary}</p></div><div className="reader-actions"><button className="secondary-btn" onClick={()=>shareBook(selected)}><Share2 size={15}/> Share book</button>{selected.pdf_path&&<><button className="primary-btn" onClick={async()=>{try{setReaderBook(await resolveBookFile(selected,'PDF'));}catch(e){setNotice(e.message||'Could not prepare PDF reader.');}}}><BookOpen size={16}/> Read PDF</button><button className="secondary-btn" onClick={()=>downloadBook(selected,'PDF')}><Download size={16}/> Save PDF offline</button></>}{selected.epub_path&&<><button className="primary-btn" onClick={async()=>{try{setReaderBook(await resolveBookFile(selected,'EPUB'));}catch(e){setNotice(e.message||'Could not prepare EPUB reader.');}}}><BookOpen size={16}/> Read EPUB</button><button className="secondary-btn" onClick={()=>downloadBook(selected,'EPUB')}><Download size={16}/> Save EPUB offline</button></>}{!selected.pdf_path&&!selected.epub_path&&<p className="small-note">No PDF or EPUB file has been attached to this title yet.</p>}</div><p className="small-note">A real reading file is required before the reader can open this title.</p></div></div></section>
      : activeTab==='Admin' && isAdmin ? <Suspense fallback={<div className="reader-loading">Opening admin workspace…</div>}><AdminPanel onBack={()=>setActiveTab('Discover')}/></Suspense> : <><section className="hero immersive-hero"><div className="hero-copy"><div className="eyebrow hero-eyebrow"><span className="eyebrow-line"/> AN OPEN WORLD OF IDEAS</div><h1>Some worlds<br/>are <em>between</em><br/>the covers.</h1><p>Step into a considered collection of books, ideas and discoveries. Find the next thing that changes how you see the world.</p><div className="hero-cta-row"><button className="hero-explore-btn" onClick={()=>document.getElementById('collection')?.scrollIntoView({behavior:'smooth'})}>Explore the collection <ArrowUpRight size={17}/></button><span className="hero-edition">VOL. 01 <i/> EST. 2026</span></div></div><div className="hero-art immersive-art" aria-hidden="true"><div className="hero-stage-glow"/><div className="hero-floating-book hero-book-back"><div className="hero-book-pages"/><div className="hero-book-face face-back"><span>THE<br/>CREATIVE<br/>MIND</span><small>STELLAR EDITIONS</small></div></div><div className="hero-floating-book hero-book-front"><div className="hero-book-pages"/><div className="hero-book-face face-front"><span>THE<br/>ART OF<br/>SEEING</span><small>A COLLECTION OF IDEAS</small></div></div><div className="hero-orbit hero-orbit-a"/><div className="hero-orbit hero-orbit-b"/><span className="hero-index">FIG. 001 — THE READING ROOM</span><span className="hero-side-note">A library without walls.</span></div><div className="hero-bottom-rule"><span>CURATED READING</span><span>SCIENCE · CULTURE · FICTION · IDEAS</span><span>SCROLL TO DISCOVER ↓</span></div></section>
      <section className="discover-section" id="collection"><div className="section-heading"><div><span className="eyebrow">THE COLLECTION</span><h2>{activeTab==='Reading list'?'Your reading list':activeTab==='Categories'?'Explore categories':activeTab==='About'?'About Stellar Library':'Find your next favourite.'}</h2></div><div className="search-box"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>e.key==='Enter'&&searchExternalCatalog()} placeholder="Search books, authors..." /><button className="catalog-search-btn" onClick={searchExternalCatalog} disabled={catalogLoading}>{catalogLoading?'…':'Open Library'}</button><button className="catalog-search-btn myanmar-search-btn" onClick={searchMyanmarCatalog} disabled={catalogLoading}>{catalogLoading?'…':'မြန်မာစာအုပ်'}</button><a className="catalog-library-link" href="https://catalogue.nlm.gov.mm/opac/index" target="_blank" rel="noreferrer">National Library ↗</a></div></div>
      {activeTab==='About'?<div className="about-panel"><h3>A library for curious minds.</h3><p>Stellar Library brings books, ideas and thoughtful writing into one calm reading space. Discover knowledge across science, psychology, history, technology and fiction.</p><div className="about-points"><span><BookOpen/> Read online</span><span><Download/> Save for offline</span><span><ShieldCheck/> Curated collection</span></div></div>:activeTab==='Categories'?<div className="category-grid">{categories.slice(1).map(c=><button key={c} onClick={()=>{setCategory(c);setActiveTab('Discover');}}><span>{c}</span><ArrowUpRight size={17}/></button>)}</div>:<><div className="category-pills">{categories.map(c=><button key={c} className={category===c?'pill active':'pill'} onClick={()=>setCategory(c)}>{c}</button>)}</div>{catalogResults.length>0&&<section className="catalog-results"><div className="catalog-heading"><span className="eyebrow">EXTERNAL BOOK CATALOGUES</span><span>{catalogResults.length} results</span></div><div className="book-grid">{catalogResults.map(book=><article className="book-card" key={book.id}><div className="cover-wrap catalog-cover">{book.cover?<img src={book.cover} alt={book.title} loading="lazy"/>:<div className="catalog-placeholder">{book.title}</div>}</div><div className="book-info"><div className="book-category">{book.category}<span>{book.year||'—'}</span></div><div className="book-title">{book.title}</div><p className="book-author">{book.author}</p>{book.description&&<p className="catalog-description">{book.description}</p>}<div className="catalog-card-actions">{book.sourceUrl&&<a className="catalog-source-link" href={book.sourceUrl} target="_blank" rel="noreferrer">Source details ↗</a>}{isAdmin&&<button className="catalog-import-btn" onClick={()=>importCatalogBook(book)}>Import as draft +</button>}</div></div></article>)}</div></section>}<div className="collection-view-switch"><span className="view-caption">BROWSE EXPERIENCE</span><div><button className={viewMode==='shelf'?'view-mode active':'view-mode'} onClick={()=>setViewMode('shelf')}>3D Bookshelf</button><button className={viewMode==='grid'?'view-mode active':'view-mode'} onClick={()=>setViewMode('grid')}>Grid view</button></div></div>{viewMode==='shelf'?<Bookshelf3D books={filtered.filter(b=>activeTab!=='Reading list'||liked.includes(b.id))} onOpen={openBook}/>:<div className="book-grid">{filtered.filter(b=>activeTab!=='Reading list'||liked.includes(b.id)).map((book,i)=><article className="book-card" key={book.id} style={{'--delay':i*45+'ms'}}><button className="cover-wrap" onClick={()=>openBook(book)}><img src={book.cover} alt={book.title} loading="lazy"/><span className="cover-open"><BookOpen size={16}/> View book</span></button><div className="book-info"><div className="book-category">{book.category}<span>{book.year}</span></div><button className="book-title" onClick={()=>openBook(book)}>{book.title}</button><p className="book-author">{book.author}</p><div className="book-stats"><span><Eye size={13}/> {book.views.toLocaleString()}</span><button className={liked.includes(book.id)?'like-btn liked':'like-btn'} onClick={()=>handleLike(book)}><Heart size={13} fill={liked.includes(book.id)?'currentColor':'none'}/> {book.likes.toLocaleString()}</button><button className={offlineIds.includes(book.id)?'download-btn saved':'download-btn'} onClick={()=>downloadBook(book)} aria-label="Download for offline"><Download size={14}/></button></div></div></article>)}</div>}{filtered.length===0&&<div className="empty-state"><Search size={25}/><h3>No books found</h3><p>Try a different title, author or category.</p></div>}</>}
      </section></>}
    </main>
    <footer><a className="brand footer-brand" href="#"><span className="brand-mark"><Library size={17}/></span><span>stellar<span className="brand-light">library</span><i>.</i></span></a><span>For the curious, the thoughtful, and the always learning.</span><span>© 2026 Stellar Library</span></footer>
    {authOpen&&<div className="modal-backdrop" onClick={()=>setAuthOpen(false)}><div className="auth-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setAuthOpen(false)}><X size={18}/></button><span className="eyebrow">WELCOME TO STELLAR</span><h2>Your next chapter<br/>begins here.</h2><p>Sign in to save books and keep your reading journey in sync.</p><button className="google-btn" onClick={handleGoogle}><span className="google-g">G</span> Continue with Google</button><div className="or-line"><span/>or use email<span/></div><input className="auth-input" type="email" placeholder="Your email address" value={email} onChange={e=>setEmail(e.target.value)}/>{otpSent&&<input className="auth-input" inputMode="numeric" placeholder="6-digit verification code" value={otp} onChange={e=>setOtp(e.target.value)}/>}<button className="primary-btn full" disabled={!email||!isSupabaseConfigured} onClick={otpSent?handleVerify:handleOtp}>{otpSent?'Verify code':'Send one-time code'}</button>{!isSupabaseConfigured&&<p className="config-hint">Authentication becomes active after the Supabase project is connected.</p>}</div></div>}
    {readerBook&&<Suspense fallback={<div className="reader-loading">Opening reader…</div>}><BookReader book={readerBook} onClose={()=>setReaderBook(null)}/></Suspense>}
    {notice&&<div className="toast"><span>{notice}</span><button onClick={()=>setNotice('')}><X size={15}/></button></div>}
  </div>;
}
createRoot(document.getElementById('root')).render(<App/>);