import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Search, BookOpen, Compass, Bookmark, Library, Sparkles, ArrowUpRight, Heart, Eye, Download, Menu, X, LogIn, ChevronRight, Clock3, ShieldCheck, Share2 } from 'lucide-react';
import { isSupabaseConfigured, supabase, signInWithGoogle, sendEmailOtp, verifyEmailOtp } from './lib/supabase.js';
import { saveBookOffline, getOfflineBook } from './lib/offline.js';
const BookReader = lazy(() => import('./reader.jsx'));
const AdminPanel = lazy(() => import('./admin.jsx'));
import './style.css';

const myanmarBooks = [["mm-001","ဓားတောင်ကိုကျော်၍ မီးပင်လယ်ကို ဖြတ်မည်","မြသန်းတင့်","မြန်မာဝတ္ထု",1973,"https://savethelibrarymyanmar.org/author/30","Save The Library"],["mm-002","အမှောင်ရိပ်ဝယ်","မြသန်းတင့်","မြန်မာဝတ္ထု",1960,"https://savethelibrarymyanmar.org/author/30","Save The Library"],["mm-003","လိုက်ခဲ့တော့ မြနန္ဒာ","မြသန်းတင့်","မြန်မာဝတ္ထု",1960,"https://savethelibrarymyanmar.org/author/30","Save The Library"],["mm-004","မေတ္တာအသင်္ချေ","မြသန်းတင့်","မြန်မာဝတ္ထု",1953,"https://savethelibrarymyanmar.org/author/30","Save The Library"],["mm-005","နွံထဲကကြာ","မြသန်းတင့်","မြန်မာဝတ္ထု",null,"https://savethelibrarymyanmar.org/author/30","Save The Library"],["mm-006","ခန်းဆောင်နီအိပ်မက်","မြသန်းတင့်","ဘာသာပြန်",null,"https://books.ygnconnect.com/","Myanmar eBook Library"],["mm-007","လေရူးသုန်သုန်","မြသန်းတင့် (ဘာသာပြန်)","ဘာသာပြန်",null,"https://savethelibrarymyanmar.org/author/30","Save The Library"],["mm-008","စစ်နှင့် ငြိမ်းချမ်းရေး","မြသန်းတင့် (ဘာသာပြန်)","ဘာသာပြန်",null,"https://savethelibrarymyanmar.org/author/30","Save The Library"],["mm-009","ညီမလေးရယ် စိုးရိမ်မိတယ်","တက္ကသိုလ်ဘုန်းနိုင်","အချစ်ဝတ္ထု",1958,"https://www.moi.gov.mm/npe/pmeaakkhkhupuukhngmeaangttng-siumhutt-caarechraattkksiulbhunniung","MOI စာရေးဆရာမှတ်တမ်း"],["mm-010","သူ့ကျွန် မခံပြီ","တက္ကသိုလ်ဘုန်းနိုင်","မြန်မာဝတ္ထု",1959,"https://www.moi.gov.mm/npe/pmeaakkhkhupuukhngmeaangttng-siumhutt-caarechraattkksiulbhunniung","MOI စာရေးဆရာမှတ်တမ်း"],["mm-011","လွမ်း","တက္ကသိုလ်ဘုန်းနိုင်","အချစ်ဝတ္ထု",1962,"https://www.moi.gov.mm/npe/pmeaakkhkhupuukhngmeaangttng-siumhutt-caarechraattkksiulbhunniung","MOI စာရေးဆရာမှတ်တမ်း"],["mm-012","နွေကန္တာဦး","တက္ကသိုလ်ဘုန်းနိုင်","အချစ်ဝတ္ထု",null,"https://catalogue.nlm.gov.mm/opac/index","National Library Catalogue"],["mm-013","ဖက်စိမ်းကွမ်းတောင်","ခင်ခင်ထူး","ဝတ္ထုတို",null,"https://book4u.shop/Catalog?categoryId=140&from=categories&pageNumber=1","Book4U"],["mm-014","ထဘီလေးတစ်ထည်နှင့် အခြားဝတ္ထုတိုများ (၁)","နုနုရည်အင်းဝ","ဝတ္ထုတို",null,"https://book4u.shop/Catalog?categoryId=140&from=categories&pageNumber=1","Book4U"],["mm-015","လက်ရွေးစင် ဝတ္ထုတိုများ","ဂျာနယ်ကျော်မမလေး","ဝတ္ထုတို",null,"https://book4u.shop/Catalog?categoryId=140&from=categories&pageNumber=1","Book4U"],["mm-016","ဝတ္ထုတိုပေါင်းချုပ်","မင်းလူ","ဝတ္ထုတို",null,"https://book4u.shop/Catalog?categoryId=140&from=categories&pageNumber=1","Book4U"],["mm-017","သရက်ထောင်ဖောက်ခဲ့စဉ်က","အောင်သင်း","ကိုယ်တွေ့မှတ်တမ်း",null,"https://books.ygnconnect.com/","Myanmar eBook Library"],["mm-018","နယ်ဘက်ကျေးဘက်မှ ဝတ္ထုများ","မြင့်သန်း","ဝတ္ထုတို",2016,"https://www.goodreads.com/book/show/34043102","Goodreads"],["mm-019","အမှတ်တရ","ဂျူး","မြန်မာဝတ္ထု",null,"https://ebooks4-mm.blogspot.com/","Myanmar book listing"],["mm-020","ချစ်သူလား စကားတစ်ပွင့် ပွင့်ခဲ့တယ်","ဂျူး","အချစ်ဝတ္ထု",null,"https://ebooks4-mm.blogspot.com/","Myanmar book listing"],["mm-021","အမှောင်ထဲက မင်းသားများ","ခက်ဇော်","မြန်မာဝတ္ထု",null,"https://ebooks4-mm.blogspot.com/","Myanmar book listing"],["mm-022","AVA 1740s","ခက်ဇော်","သမိုင်းဝတ္ထု",null,"https://ebooks4-mm.blogspot.com/","Myanmar book listing"],["mm-023","သတ္တဝါတို့၏သံသရာ","သော်တာဆွေ","မြန်မာစာပေ",null,"https://catalogue.nlm.gov.mm/opac/index","National Library Catalogue"],["mm-024","ဆားပုလင်းနှင်းမောင်","မင်းသိင်္ခ","စုံထောက်ဝတ္ထု",null,"https://catalogue.nlm.gov.mm/opac/index","National Library Catalogue"],["mm-025","ဦးစံရှားပေါင်းချုပ်","ရွှေဥဒေါင်း","စုံထောက်ဝတ္ထု",null,"https://catalogue.nlm.gov.mm/opac/index","National Library Catalogue"],["mm-026","စာဖတ်သမားများ၏ မှတ်စုများ","ဖေမြင့်","သုတစာပေ",null,"https://book4u.shop/Catalog?categoryId=140&from=categories&pageNumber=1","Book4U"],["mm-027","သင်္ဘောသား သုံးယောက် ဟာသဝတ္ထုတိုများ","သော်တာဆွေ","ဟာသ",null,"https://books.ygnconnect.com/","Myanmar eBook Library"]] .map(([id,title,author,category,year,sourceUrl,sourceLabel])=>({id,title,author,category,year,pages:null,summary:'စာအုပ်အကြောင်းအရာနှင့် ထပ်မံအချက်အလက်များကို မူရင်း catalogue မှ ကြည့်ရှုနိုင်သည်။',aiSummary:'',cover:'',format:'Catalog',views:0,likes:0,language:'my',sourceUrl,sourceLabel}));
const initialBooks = myanmarBooks
const categories = ['All books','မြန်မာဝတ္ထု','အချစ်ဝတ္ထု','ဝတ္ထုတို','ဘာသာပြန်','သမိုင်းဝတ္ထု','စုံထောက်ဝတ္ထု','သုတစာပေ','ဟာသ','ကိုယ်တွေ့မှတ်တမ်း','မြန်မာစာပေ','Science','Psychology','Self Development','Finance','Fiction','Technology','History','Biography'];

function App() {
  const [books,setBooks] = useState(initialBooks);
  const [query,setQuery] = useState('');
  const [category,setCategory] = useState('All books');
  const [activeTab,setActiveTab] = useState('Discover');
  const [selected,setSelected] = useState(null);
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
      {activeTab==='Admin' && isAdmin ? <Suspense fallback={<div className="reader-loading">Opening admin workspace…</div>}><AdminPanel onBack={()=>setActiveTab('Discover')}/></Suspense> : <><section className="hero editorial-hero">
  <div className="editorial-masthead">
    <div className="editorial-publisher"><span>STELLAR LIBRARY PRESS</span><strong>Curated books for curious readers.</strong><small>Independent reading · Thoughtful discoveries · Est. 2026</small></div>
    <div className="editorial-season"><strong>WINTER 2026</strong><small>STELLAR LIBRARY BOOKS</small></div>
  </div>
  <div className="editorial-feature">
    <aside className="editorial-book-info">
      <div className="editorial-book-meta"><span>FEATURED TITLE</span><span>VOL. 01</span></div>
      <h1>The Salt<br/>Library</h1>
      <p className="editorial-author">A NOVEL · ELENA VARGA <span>€24.00</span></p>
      <p className="editorial-description">In a city where memory is catalogued in seawater, Mara discovers a library of lost stories. Each book holds a life someone tried to forget — and one volume carries the truth about her own family.</p>
      <blockquote>“A haunting tale of a book—quietly devastating.”</blockquote>
      <button className="editorial-discover" onClick={()=>document.getElementById('collection')?.scrollIntoView({behavior:'smooth'})}>DISCOVER THE COLLECTION <ArrowUpRight size={14}/></button>
    </aside>
    <div className="editorial-book-stage" aria-label="Three-dimensional display of featured books">
      <div className="editorial-stage-glow"/>
      <div className="editorial-book editorial-book-antique"><div className="editorial-book-spine"/><div className="editorial-antique-art"><svg className="cover-art atlas-art" viewBox="0 0 180 270" aria-hidden="true"><defs><linearGradient id="atlasBg" x2="0" y2="1"><stop stopColor="#37271d"/><stop offset="1" stopColor="#120f0c"/></linearGradient></defs><rect width="180" height="270" fill="url(#atlasBg)"/><path d="M15 28L88 8l75 27-10 196-65 24-76-29z" fill="none" stroke="#b58b4d" strokeWidth="1.5"/><circle cx="91" cy="123" r="65" fill="none" stroke="#c5a46a" opacity=".75"/><circle cx="91" cy="123" r="48" fill="none" stroke="#c5a46a" opacity=".5"/><path d="M30 123Q91 44 151 123Q91 202 30 123Z" fill="none" stroke="#d1b578"/><path d="M91 55V191M23 123H158M48 79l86 88m0-88-86 88" stroke="#c5a46a" opacity=".7"/><path d="M91 67l9 48-9 61-9-61z" fill="#b58b4d" opacity=".4"/><text x="90" y="222" fill="#e2c68c" fontSize="11" letterSpacing="2" textAnchor="middle">ATLAS • 1894</text></svg><span>THE<br/>GOLDEN<br/>ATLAS</span><small>AN ILLUSTRATED EDITION</small></div></div>
      <div className="editorial-book editorial-book-glass"><div className="editorial-book-spine"/><div className="editorial-glass-art"><svg className="cover-art glass-art" viewBox="0 0 180 270" aria-hidden="true"><defs><linearGradient id="glassSky" x2="0" y2="1"><stop stopColor="#a9c5c0"/><stop offset=".55" stopColor="#587a7b"/><stop offset="1" stopColor="#1e3438"/></linearGradient></defs><rect width="180" height="270" fill="url(#glassSky)"/><circle cx="133" cy="42" r="23" fill="#e1dfc2" opacity=".45"/><path d="M12 244V95L90 27l78 68v149M12 95h156M25 244V101l65-58 65 58v143M90 43v201M25 156h130M43 84l47 42 47-42" fill="none" stroke="#e0eee0" strokeWidth="4" opacity=".8"/><path d="M35 241q-5-80 30-106 24 24 17 106m20 0q-3-66 28-92 28 26 23 92" fill="#244b43" opacity=".78"/><path d="M0 250h180v20H0z" fill="#182d31"/></svg><span>GLASS<br/>ORCHARD</span><small>Mikael Kassar</small></div></div>
      <div className="editorial-book editorial-book-salt"><div className="editorial-book-spine"/><div className="editorial-salt-art"><svg className="cover-art salt-art" viewBox="0 0 240 360" aria-hidden="true"><defs><linearGradient id="saltSky" x2="0" y2="1"><stop stopColor="#f2a34b"/><stop offset=".5" stopColor="#e97828"/><stop offset="1" stopColor="#8c4825"/></linearGradient><linearGradient id="saltSea" x2="0" y2="1"><stop stopColor="#71969a"/><stop offset="1" stopColor="#152f3b"/></linearGradient></defs><rect width="240" height="360" fill="url(#saltSky)"/><circle cx="178" cy="143" r="38" fill="#f8cb7d" opacity=".6"/><path d="M0 197L45 168l32 17 43-48 43 34 37-23 40 32v87H0z" fill="#6f7770"/><path d="M0 229q48-18 90 0t150-5v136H0z" fill="url(#saltSea)"/><path d="M0 258q42-12 80 0t80 0 80 0M0 286q42-10 80 0t80 0 80 0" fill="none" stroke="#c8d2bd" strokeWidth="3" opacity=".5"/><path d="M50 210v-39h48v39m-43-39 19-28 19 28m-43 0h48m-39 0v39m30-39v39" fill="#d9c3a0" stroke="#564a3b" strokeWidth="3"/><path d="M105 226v-57h57v57m-52-57 24-32 24 32" fill="#d8c5a1" stroke="#51483c" strokeWidth="3"/><path d="M0 318q60-25 120 0t120 0v42H0z" fill="#102a34" opacity=".8"/></svg><span>THE SALT<br/>LIBRARY</span><small>Elena Varga</small><i>BOUQUET FICTION</i></div></div>
      <span className="editorial-stage-caption">A STORY WAITING TO BE OPENED</span>
    </div>
    <nav className="editorial-side-nav" aria-label="Featured sections">
      <a href="#collection">BOOKS <span>+</span></a><a href="#collection">AUTHORS <span>↗</span></a><a href="#collection">ABOUT <span>↗</span></a><a href="#collection">SUBMISSIONS <span>↗</span></a><a href="#collection">JOURNAL <span>↗</span></a><a href="#collection">CONTACT <span>↗</span></a>
    </nav>
  </div>
  <div className="editorial-bottom"><span>SCROLL OR USE THE ARROW KEYS TO EXPLORE</span><span>01 / 08</span></div>
</section>
      <section className="discover-section" id="collection"><div className="section-heading"><div><span className="eyebrow">THE COLLECTION</span><h2>{activeTab==='Reading list'?'Your reading list':activeTab==='Categories'?'Explore categories':activeTab==='About'?'About Stellar Library':'Find your next favourite.'}</h2></div><div className="search-box"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>e.key==='Enter'&&searchExternalCatalog()} placeholder="Search books, authors..." /><button className="catalog-search-btn" onClick={searchExternalCatalog} disabled={catalogLoading}>{catalogLoading?'…':'Open Library'}</button><button className="catalog-search-btn myanmar-search-btn" onClick={searchMyanmarCatalog} disabled={catalogLoading}>{catalogLoading?'…':'မြန်မာစာအုပ်'}</button><a className="catalog-library-link" href="https://catalogue.nlm.gov.mm/opac/index" target="_blank" rel="noreferrer">National Library ↗</a><a className="catalog-library-link" href="https://books.ygnconnect.com/" target="_blank" rel="noreferrer">630 Myanmar eBooks ↗</a><a className="catalog-library-link" href="https://savethelibrarymyanmar.org/" target="_blank" rel="noreferrer">Save The Library ↗</a><a className="catalog-library-link" href="https://book4u.shop/" target="_blank" rel="noreferrer">Book4U ↗</a></div></div>
      {activeTab==='About'?<div className="about-panel"><h3>A library for curious minds.</h3><p>Stellar Library brings books, ideas and thoughtful writing into one calm reading space. Discover knowledge across science, psychology, history, technology and fiction.</p><div className="about-points"><span><BookOpen/> Read online</span><span><Download/> Save for offline</span><span><ShieldCheck/> Curated collection</span></div></div>:activeTab==='Categories'?<div className="category-grid">{categories.slice(1).map(c=><button key={c} onClick={()=>{setCategory(c);setActiveTab('Discover');}}><span>{c}</span><ArrowUpRight size={17}/></button>)}</div>:<><div className="category-pills">{categories.map(c=><button key={c} className={category===c?'pill active':'pill'} onClick={()=>setCategory(c)}>{c}</button>)}</div>{catalogResults.length>0&&<section className="catalog-results"><div className="catalog-heading"><span className="eyebrow">EXTERNAL BOOK CATALOGUES</span><span>{catalogResults.length} results</span></div><div className="book-grid">{catalogResults.map(book=><article className="book-card" key={book.id}><div className="cover-wrap catalog-cover">{book.cover?<img src={book.cover} alt={book.title} loading="lazy"/>:<div className="catalog-placeholder">{book.title}</div>}</div><div className="book-info"><div className="book-category">{book.category}<span>{book.year||'—'}</span></div><div className="book-title">{book.title}</div><p className="book-author">{book.author}</p>{book.description&&<p className="catalog-description">{book.description}</p>}<div className="catalog-card-actions">{book.sourceUrl&&<a className="catalog-source-link" href={book.sourceUrl} target="_blank" rel="noreferrer">Source details ↗</a>}{isAdmin&&<button className="catalog-import-btn" onClick={()=>importCatalogBook(book)}>Import as draft +</button>}</div></div></article>)}</div></section>}<div className="book-grid">{filtered.filter(b=>activeTab!=='Reading list'||liked.includes(b.id)).map((book,i)=><article className="book-card" key={book.id} style={{'--delay':i*45+'ms'}}><button className="cover-wrap" onClick={()=>openBook(book)}>{book.cover?<img src={book.cover} alt={book.title} loading="lazy"/>:<span className="catalog-placeholder">{book.title}</span>}<span className="cover-open"><BookOpen size={16}/> View book</span></button><div className="book-info"><div className="book-category">{book.category}<span>{book.year}</span></div><button className="book-title" onClick={()=>openBook(book)}>{book.title}</button><p className="book-author">{book.author}</p><div className="book-stats"><span><Eye size={13}/> {book.views.toLocaleString()}</span><button className={liked.includes(book.id)?'like-btn liked':'like-btn'} onClick={()=>handleLike(book)}><Heart size={13} fill={liked.includes(book.id)?'currentColor':'none'}/> {book.likes.toLocaleString()}</button><button className={offlineIds.includes(book.id)?'download-btn saved':'download-btn'} onClick={()=>downloadBook(book)} aria-label="Download for offline"><Download size={14}/></button></div></div></article>)}</div>}{filtered.length===0&&<div className="empty-state"><Search size={25}/><h3>No books found</h3><p>Try a different title, author or category.</p></div>}</>}
      </section></>}
    </main>
    <footer><a className="brand footer-brand" href="#"><span className="brand-mark"><Library size={17}/></span><span>stellar<span className="brand-light">library</span><i>.</i></span></a><span>For the curious, the thoughtful, and the always learning.</span><span>© 2026 Stellar Library</span></footer>
    {selected&&<div className="book-detail-backdrop" onClick={()=>setSelected(null)}><section className="book-detail-stage" role="dialog" aria-modal="true" aria-label={selected.title} onClick={e=>e.stopPropagation()}><button className="book-detail-close" onClick={()=>setSelected(null)} aria-label="Close book details"><X size={19}/></button><div className="detail-stage-orbit detail-stage-orbit-a"/><div className="detail-stage-orbit detail-stage-orbit-b"/><div className="detail-stage-visual"><span className="detail-stage-kicker">STELLAR LIBRARY · SELECTED READING</span><div className="detail-book-float"><div className="detail-book-pages"/><div className="detail-book-cover">{selected.cover?<img src={selected.cover} alt={selected.title}/>:<div className="detail-book-placeholder">{selected.title}</div>}<span className="detail-book-shine"/></div></div><div className="detail-stage-quote"><span>✦</span><p>A little reading<br/>goes a long way.</p></div><span className="detail-stage-index">VOL. 01 / {selected.category||'BOOK'}</span></div><div className="detail-stage-copy"><span className="eyebrow">NOW OPEN · {selected.year||'EDITION UNKNOWN'}</span><h2>{selected.title}</h2><p className="book-detail-author">by {selected.author||'Unknown author'}</p><div className="book-detail-rule"/><div className="book-detail-summary"><span className="eyebrow">EDITOR'S SUMMARY</span><p>{selected.summary||'A summary has not been added for this title yet.'}</p></div>{selected.aiSummary&&<div className="book-detail-summary ai"><span className="eyebrow"><Sparkles size={13}/> AI SUMMARY</span><p>{selected.aiSummary}</p></div>}<div className="book-detail-actions"><button className="secondary-btn" onClick={()=>shareBook(selected)}><Share2 size={15}/> Share book</button>{selected.sourceUrl&&<a className="catalog-source-link" href={selected.sourceUrl} target="_blank" rel="noreferrer">{selected.sourceLabel||'Catalogue record'} ↗</a>}{selected.pdf_path&&<><button className="primary-btn" onClick={async()=>{try{setReaderBook(await resolveBookFile(selected,'PDF'));}catch(e){setNotice(e.message||'Could not prepare PDF reader.');}}}><BookOpen size={16}/> Read PDF</button><button className="secondary-btn" onClick={()=>downloadBook(selected,'PDF')}><Download size={16}/> Save PDF offline</button></>}{selected.epub_path&&<><button className="primary-btn" onClick={async()=>{try{setReaderBook(await resolveBookFile(selected,'EPUB'));}catch(e){setNotice(e.message||'Could not prepare EPUB reader.');}}}><BookOpen size={16}/> Read EPUB</button><button className="secondary-btn" onClick={()=>downloadBook(selected,'EPUB')}><Download size={16}/> Save EPUB offline</button></>}{!selected.pdf_path&&!selected.epub_path&&<p className="small-note">Reading file not available yet. Check the catalogue source for this title.</p>}</div></div></section></div>}
    {authOpen&&<div className="modal-backdrop" onClick={()=>setAuthOpen(false)}><div className="auth-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setAuthOpen(false)}><X size={18}/></button><span className="eyebrow">WELCOME TO STELLAR</span><h2>Your next chapter<br/>begins here.</h2><p>Sign in to save books and keep your reading journey in sync.</p><button className="google-btn" onClick={handleGoogle}><span className="google-g">G</span> Continue with Google</button><div className="or-line"><span/>or use email<span/></div><input className="auth-input" type="email" placeholder="Your email address" value={email} onChange={e=>setEmail(e.target.value)}/>{otpSent&&<input className="auth-input" inputMode="numeric" placeholder="6-digit verification code" value={otp} onChange={e=>setOtp(e.target.value)}/>}<button className="primary-btn full" disabled={!email||!isSupabaseConfigured} onClick={otpSent?handleVerify:handleOtp}>{otpSent?'Verify code':'Send one-time code'}</button>{!isSupabaseConfigured&&<p className="config-hint">Authentication becomes active after the Supabase project is connected.</p>}</div></div>}
    {readerBook&&<Suspense fallback={<div className="reader-loading">Opening reader…</div>}><BookReader book={readerBook} onClose={()=>setReaderBook(null)}/></Suspense>}
    {notice&&<div className="toast"><span>{notice}</span><button onClick={()=>setNotice('')}><X size={15}/></button></div>}
  </div>;
}
createRoot(document.getElementById('root')).render(<App/>);