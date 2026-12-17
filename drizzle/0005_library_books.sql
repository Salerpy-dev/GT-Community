CREATE TABLE IF NOT EXISTS library_books (
 id INTEGER PRIMARY KEY,
 title TEXT NOT NULL,
 author TEXT NOT NULL,
 total INTEGER NOT NULL,
 cover TEXT NOT NULL,
 search_text TEXT NOT NULL,
 contributor TEXT NOT NULL,
 UNIQUE(title COLLATE NOCASE,author COLLATE NOCASE,total,cover)
);
CREATE INDEX IF NOT EXISTS library_contributor ON library_books(contributor);
