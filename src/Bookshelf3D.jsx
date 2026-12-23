import React from 'react';
import { ArrowUpRight, BookOpen } from 'lucide-react';

export default function Bookshelf3D({ books = [], onOpen }) {
  const shelves = [];
  for (let index = 0; index < books.length; index += 4) {
    shelves.push(books.slice(index, index + 4));
  }

  return <section className="stellar-library-scene" aria-label="Vertical 3D bookshelf">
    <div className="shelf-scene-top">
      <div>
        <span className="shelf-kicker">THE STELLAR COLLECTION · 001</span>
        <h3>Stories worth <em>staying for.</em></h3>
        <p>Explore the collection, one shelf at a time.</p>
      </div>
      <div className="shelf-controls shelf-count">
        <span>{String(books.length).padStart(2, '0')} <i>BOOKS</i></span>
      </div>
    </div>
    {books.length ? <div className="shelf-room">
      <div className="shelf-room-header">
        <span>SELECTED TITLES</span>
        <span>VERTICAL COLLECTION</span>
      </div>
      <div className="shelf-perspective">
        <div className="shelf-back-wall"><div className="shelf-wall-light"/></div>
        {shelves.map((shelf, shelfIndex) => <div className="shelf-level" key={shelfIndex}>
          <div className="shelf-books-row">
            {shelf.map((book, index) => <button
              className="shelf-book"
              key={book.id}
              style={{
                '--book-index': index,
                '--book-h': (205 + ((shelfIndex * 4 + index) % 4) * 10) + 'px',
                '--book-tilt': (((index % 2 === 0 ? -1 : 1) * (3 + ((shelfIndex * 4 + index) % 3))) + 'deg')
              }}
              onClick={() => onOpen?.(book)}
              aria-label={'Explore ' + book.title}
            >
              <span className="shelf-book-pages"/>
              <span className="shelf-book-cover">
                {book.cover ? <img src={book.cover} alt="" loading="lazy"/> : <span className="shelf-book-fallback">{book.title}</span>}
                <span className="shelf-book-shine"/>
              </span>
              <span className="shelf-book-spine">{book.title}</span>
              <span className="shelf-book-meta"><strong>{book.title}</strong><small>{book.author}</small></span>
              <span className="shelf-book-open"><BookOpen size={13}/> Explore title <ArrowUpRight size={12}/></span>
            </button>)}
          </div>
          <div className="shelf-plank"><span/></div>
          <div className="shelf-plank-shadow"/>
        </div>)}
      </div>
      <div className="shelf-room-footer">
        <span>✳</span><span>Every cover is an invitation.</span><span className="shelf-footer-line"/><span>{String(books.length).padStart(2, '0')} TITLES</span>
      </div>
    </div> : <div className="shelf-empty">No books in this section yet.</div>}
  </section>;
}
