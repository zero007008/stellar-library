import React, { useEffect, useState } from 'react';
import { ArrowLeft, BookPlus, FileText, ImagePlus, Pencil, Trash2, UploadCloud } from 'lucide-react';
import { supabase } from './lib/supabase.js';

const emptyBook = { title:'', author:'', category:'Knowledge', description:'', published_year:'', editor_summary:'', ai_summary:'', status:'draft', pdf_path:null, epub_path:null, cover_path:null };

async function upload(bucket, file, folder) {
  if (!file) return null;
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
  const path = folder + '/' + crypto.randomUUID() + '/' + safeName;
  const { data, error } = await supabase.storage.from(bucket).upload(path, file, { upsert:false, contentType:file.type || undefined });
  if (error) throw error;
  return data.path;
}

export default function AdminPanel({ onBack }) {
  const [tab,setTab] = useState('books');
  const [books,setBooks] = useState([]);
  const [posts,setPosts] = useState([]);
  const [form,setForm] = useState(emptyBook);
  const [editing,setEditing] = useState(null);
  const [pdf,setPdf] = useState(null);
  const [epub,setEpub] = useState(null);
  const [cover,setCover] = useState(null);
  const [post,setPost] = useState({title:'',slug:'',body:'',status:'draft'});
  const [postImage,setPostImage] = useState(null);
  const [editingPost,setEditingPost] = useState(null);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');

  async function refresh() {
    const [bookResult,postResult] = await Promise.all([
      supabase.from('books').select('*').order('created_at',{ascending:false}),
      supabase.from('blog_posts').select('*').order('created_at',{ascending:false})
    ]);
    if(bookResult.error) setMessage(bookResult.error.message); else setBooks(bookResult.data || []);
    if(postResult.error) setMessage(postResult.error.message); else setPosts(postResult.data || []);
  }
  useEffect(()=>{refresh();},[]);

  function editBook(book) {
    setEditing(book.id);
    setForm({...emptyBook,...book,published_year:book.published_year||''});
    setPdf(null);setEpub(null);setCover(null);
    window.scrollTo({top:0,behavior:'smooth'});
  }
  function resetBook() { setEditing(null);setForm(emptyBook);setPdf(null);setEpub(null);setCover(null); }

  async function saveBook(event) {
    event.preventDefault();
    if(!form.title.trim()||!form.author.trim()||!form.category.trim()) {setMessage('Title, author and category are required.');return;}
    setBusy(true);setMessage('');
    try {
      const pdfPath=await upload('book-files',pdf,'books');
      const epubPath=await upload('book-files',epub,'books');
      const coverPath=await upload('blog-images',cover,'book-covers');
      const payload={
        title:form.title.trim(),author:form.author.trim(),category:form.category.trim(),
        description:form.description, published_year:form.published_year?Number(form.published_year):null,
        editor_summary:form.editor_summary,ai_summary:form.ai_summary,status:form.status,
        pdf_path:pdfPath||form.pdf_path||null,epub_path:epubPath||form.epub_path||null,
        cover_path:coverPath||form.cover_path||null
      };
      if(payload.status==='published'&&!payload.pdf_path&&!payload.epub_path) throw new Error('Upload a PDF or EPUB file before publishing.');
      const result=editing
        ? await supabase.from('books').update(payload).eq('id',editing)
        : await supabase.from('books').insert(payload);
      if(result.error) throw result.error;
      resetBook();await refresh();setMessage(editing?'Book updated.':'Book saved as '+payload.status+'.');
    } catch(error) {setMessage(error.message||'Could not save this book.');}
    finally {setBusy(false);}
  }

  async function deleteBook(book) {
    if(!window.confirm('Delete "'+book.title+'"? This cannot be undone.')) return;
    const bookPaths=[book.pdf_path,book.epub_path].filter(Boolean);
    const coverPaths=book.cover_path?[book.cover_path]:[];
    const result=await supabase.from('books').delete().eq('id',book.id);
    if(result.error){setMessage(result.error.message);return;}
    if(bookPaths.length) await supabase.storage.from('book-files').remove(bookPaths);
    if(coverPaths.length) await supabase.storage.from('blog-images').remove(coverPaths);
    setBooks(items=>items.filter(item=>item.id!==book.id));setMessage('Book deleted.');
  }

  async function savePost(event) {
    event.preventDefault();
    if(!post.title.trim()||!post.body.trim()) {setMessage('Blog title and article body are required.');return;}
    setBusy(true);setMessage('');
    try {
      const imagePath=await upload('blog-images',postImage,'blog');
      const {data:{user:currentUser},error:userError}=await supabase.auth.getUser();
      if(userError||!currentUser) throw new Error('Please sign in again before publishing.');
      const payload={author_id:currentUser.id,title:post.title.trim(),slug:(post.slug||post.title).toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''),body:post.body,cover_path:imagePath||undefined,status:post.status,published_at:post.status==='published'?new Date().toISOString():null};
      const result=editingPost
        ? await supabase.from('blog_posts').update(payload).eq('id',editingPost)
        : await supabase.from('blog_posts').insert(payload);
      if(result.error) throw result.error;
      setPost({title:'',slug:'',body:'',status:'draft'});setPostImage(null);setEditingPost(null);await refresh();setMessage('Blog post saved.');
    } catch(error) {setMessage(error.message||'Could not save the blog post.');}
    finally {setBusy(false);}
  }

  async function deletePost(item) {
    if(!window.confirm('Delete "'+item.title+'"?')) return;
    const {error}=await supabase.from('blog_posts').delete().eq('id',item.id);
    if(error){setMessage(error.message);return;}
    setPosts(items=>items.filter(p=>p.id!==item.id));setMessage('Blog post deleted.');
  }

  return <section className="admin-panel">
    <div className="admin-topline"><button className="back-link" onClick={onBack}><ArrowLeft size={15}/> Back to library</button><span className="admin-label">ADMIN WORKSPACE · PRIVATE</span></div>
    <div className="admin-heading"><div><span className="eyebrow">LIBRARY MANAGEMENT</span><h1>Admin <em>workspace.</em></h1><p>Manage the catalogue, reading files and editorial content.</p></div><div className="admin-tabs"><button className={tab==='books'?'active':''} onClick={()=>setTab('books')}><BookPlus size={15}/> Books</button><button className={tab==='blog'?'active':''} onClick={()=>setTab('blog')}><FileText size={15}/> Blog</button></div></div>
    {message&&<div className="admin-message" role="status">{message}<button onClick={()=>setMessage('')}>×</button></div>}
    {tab==='books'?<div className="admin-columns">
      <form className="admin-form" onSubmit={saveBook}>
        <div className="admin-form-heading"><h2>{editing?'Edit book':'Add a book'}</h2><span>PDF + EPUB supported</span></div>
        <label>Book title<input required value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="Enter the book title"/></label>
        <div className="admin-form-row"><label>Author<input required value={form.author} onChange={e=>setForm({...form,author:e.target.value})} placeholder="Author name"/></label><label>Category<input required value={form.category} onChange={e=>setForm({...form,category:e.target.value})} placeholder="Science, Fiction..."/></label></div>
        <div className="admin-form-row"><label>Publication year<input type="number" value={form.published_year} onChange={e=>setForm({...form,published_year:e.target.value})} placeholder="2026"/></label><label>Publish status<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></label></div>
        <label>Description<textarea rows="3" value={form.description||''} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Short book description"/></label>
        <label>Editor's summary<textarea rows="3" value={form.editor_summary||''} onChange={e=>setForm({...form,editor_summary:e.target.value})} placeholder="Admin-written summary"/></label>
        <label>AI summary<textarea rows="3" value={form.ai_summary||''} onChange={e=>setForm({...form,ai_summary:e.target.value})} placeholder="AI-generated summary (paste or generate later)"/></label>
        <div className="admin-upload-grid"><label><UploadCloud size={17}/> PDF file<input type="file" accept="application/pdf,.pdf" onChange={e=>setPdf(e.target.files?.[0]||null)}/><small>{pdf?.name|| (form.pdf_path?'Existing PDF attached':'Choose PDF')}</small></label><label><UploadCloud size={17}/> EPUB file<input type="file" accept=".epub,application/epub+zip" onChange={e=>setEpub(e.target.files?.[0]||null)}/><small>{epub?.name||(form.epub_path?'Existing EPUB attached':'Choose EPUB')}</small></label><label><ImagePlus size={17}/> Cover image<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>setCover(e.target.files?.[0]||null)}/><small>{cover?.name||(form.cover_path?'Existing cover attached':'Choose image')}</small></label></div>
        <div className="admin-form-actions"><button className="primary-btn" disabled={busy}>{busy?'Saving…':editing?'Save changes':'Add book'}</button>{editing&&<button type="button" className="secondary-btn" onClick={resetBook}>Cancel edit</button>}</div>
      </form>
      <div className="admin-list"><div className="admin-list-heading"><h2>Books <span>{books.length}</span></h2><button onClick={refresh}>Refresh ↻</button></div>{books.map(book=><article className="admin-list-item" key={book.id}><div><strong>{book.title}</strong><small>{book.author} · {book.category} · {book.status}</small><small>{book.pdf_path?'PDF ':''}{book.epub_path?'EPUB':''}</small></div><div><button onClick={()=>editBook(book)} aria-label="Edit book"><Pencil size={15}/></button><button onClick={()=>deleteBook(book)} aria-label="Delete book"><Trash2 size={15}/></button></div></article>)}</div>
    </div>:<div className="admin-columns">
      <form className="admin-form" onSubmit={savePost}><div className="admin-form-heading"><h2>{editingPost?'Edit article':'Write a blog post'}</h2><span>Editorial</span></div>
        <label>Title<input required value={post.title} onChange={e=>setPost({...post,title:e.target.value})} placeholder="Article title"/></label>
        <label>URL slug<input value={post.slug} onChange={e=>setPost({...post,slug:e.target.value})} placeholder="article-url-slug"/></label>
        <label>Article body<textarea required rows="13" value={post.body} onChange={e=>setPost({...post,body:e.target.value})} placeholder="Write your article here…"/></label>
        <label>Cover image<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>setPostImage(e.target.files?.[0]||null)}/></label>
        <label>Publish status<select value={post.status} onChange={e=>setPost({...post,status:e.target.value})}><option value="draft">Draft</option><option value="published">Published</option></select></label>
        <div className="admin-form-actions"><button className="primary-btn" disabled={busy}>{busy?'Saving…':'Save article'}</button></div>
      </form>
      <div className="admin-list"><div className="admin-list-heading"><h2>Articles <span>{posts.length}</span></h2><button onClick={refresh}>Refresh ↻</button></div>{posts.map(item=><article className="admin-list-item" key={item.id}><div><strong>{item.title}</strong><small>/{item.slug} · {item.status}</small></div><div><button onClick={()=>{setEditingPost(item.id);setPost({title:item.title,slug:item.slug,body:item.body,status:item.status});}} aria-label="Edit article"><Pencil size={15}/></button><button onClick={()=>deletePost(item)} aria-label="Delete article"><Trash2 size={15}/></button></div></article>)}</div>
    </div>}
  </section>;
}
