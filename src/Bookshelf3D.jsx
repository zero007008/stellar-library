import React from 'react';
import { ArrowUpRight, BookOpen, ChevronLeft, ChevronRight, MoveHorizontal } from 'lucide-react';

export default function Bookshelf3D({ books = [], onOpen }) {
  const [offset, setOffset] = React.useState(0);
  const viewportRef = React.useRef(null);
  const dragRef = React.useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });
  const visibleBooks = books.slice(offset, offset + 8);
  const canPrev = offset > 0;
  const canNext = offset + 8 < books.length;
  const movePage = (direction) => {
    const next = Math.max(0, Math.min(Math.max(0, books.length - 8), offset + direction * 8));
    setOffset(next);
    if (viewportRef.current) viewportRef.current.scrollTo({ left: 0, behavior: 'smooth' });
  };
  const onPointerDown = (event) => {
    if (event.pointerType === 'touch') return;
    const node = viewportRef.current;
    if (!node) return;
    dragRef.current = { active: true, startX: event.clientX, scrollLeft: node.scrollLeft, moved: false };
    node.setPointerCapture?.(event.pointerId);
  };
  const onPointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag.active || !viewportRef.current) return;
    const delta = event.clientX - drag.startX;
    if (Math.abs(delta) > 5) drag.moved = true;
    viewportRef.current.scrollLeft = drag.scrollLeft - delta;
  };
  const onPointerUp = () => {
    dragRef.current.active = false;
    window.setTimeout(() => { dragRef.current.moved = false; }, 0);
  };
  const handleOpen = (book) => { if (!dragRef.current.moved) onOpen?.(book); };

  return <section className="stellar-library-scene" aria-label="Interactive 3D bookshelf">
    <div className="shelf-scene-top">
      <div><span className="shelf-kicker">THE STELLAR COLLECTION · 001</span><h3>Stories worth <em>staying for.</em></h3><p>Move through the collection. Pull a title forward to explore.</p></div>
      <div className="shelf-controls"><span>{books.length ? String(offset + 1).padStart(2,'0') : '00'} <i>/ {String(books.length).padStart(2,'0')}</i></span><button aria-label="Previous books" disabled={!canPrev} onClick={()=>movePage(-1)}><ChevronLeft size={17}/></button><button aria-label="Next books" disabled={!canNext} onClick={()=>movePage(1)}><ChevronRight size={17}/></button></div>
    </div>
    {books.length ? <div className="shelf-room">
      <div className="shelf-room-header"><span>SELECTED TITLES</span><span>DRAG TO BROWSE <MoveHorizontal size={13}/></span></div>
      <div className="shelf-perspective" ref={viewportRef} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onPointerLeave={onPointerUp} onWheel={event=>{if(Math.abs(event.deltaY)>Math.abs(event.deltaX)) event.currentTarget.scrollLeft+=event.deltaY;}}>
        <div className="shelf-back-wall"><div className="shelf-wall-light"/></div>
        <div className="shelf-books-row">{visibleBooks.map((book,index)=><button className="shelf-book" key={book.id} style={{'--book-index':index,'--book-h':(205+(index%4)*10)+'px','--book-tilt':((index%2===0?-1:1)*(3+(index%3)))+'deg'}} onClick={()=>handleOpen(book)} aria-label={'Explore '+book.title}>
          <span className="shelf-book-pages"/><span className="shelf-book-cover">{book.cover?<img src={book.cover} alt="" loading="lazy"/>:<span className="shelf-book-fallback">{book.title}</span>}<span className="shelf-book-shine"/></span>
          <span className="shelf-book-spine">{book.title}</span><span className="shelf-book-meta"><strong>{book.title}</strong><small>{book.author}</small></span><span className="shelf-book-open"><BookOpen size={13}/> Explore title <ArrowUpRight size={12}/></span>
        </button>)}</div><div className="shelf-plank"><span/></div><div className="shelf-plank-shadow"/>
      </div>
      <div className="shelf-room-footer"><span>✳</span><span>Every cover is an invitation.</span><span className="shelf-footer-line"/><span>{String(books.length).padStart(2,'0')} TITLES</span></div>
    </div> : <div className="shelf-empty">No books in this section yet.</div>}
  </section>;
}
