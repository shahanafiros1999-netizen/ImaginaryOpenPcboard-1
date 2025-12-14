document.addEventListener('DOMContentLoaded', () => {
  const tocContainer = document.getElementById('tableOfContents');
  const contentArea = document.getElementById('contentArea');
  const searchInput = document.getElementById('searchInput');
  const searchResults = document.getElementById('searchResults');
  
  let chapters = [];
  
  async function loadTableOfContents() {
    try {
      const response = await fetch('/api/chapters');
      chapters = await response.json();
      renderToc();
    } catch (error) {
      console.error('Failed to load chapters:', error);
      tocContainer.innerHTML = '<p style="padding: 20px; color: #888;">Failed to load document</p>';
    }
  }
  
  function renderToc() {
    tocContainer.innerHTML = chapters.map((ch, idx) => {
      const letter = ch.title.match(/Annexure ([A-Z])/)?.[1] || (idx + 1);
      const shortTitle = ch.title.replace(/^Annexure [A-Z] — /, '');
      return `
        <div class="toc-item" data-id="${ch.id}">
          <span class="chapter-letter">${letter}</span>
          <span class="chapter-title">${shortTitle}</span>
        </div>
      `;
    }).join('');
    
    tocContainer.querySelectorAll('.toc-item').forEach(item => {
      item.addEventListener('click', () => loadChapter(item.dataset.id));
    });
  }
  
  async function loadChapter(id) {
    try {
      const response = await fetch(`/api/chapter/${id}`);
      const chapter = await response.json();
      
      document.querySelectorAll('.toc-item').forEach(item => {
        item.classList.toggle('active', item.dataset.id === id);
      });
      
      contentArea.innerHTML = `
        <div class="chapter-header">
          <h1>${chapter.title}</h1>
        </div>
        <div class="chapter-content">
          ${chapter.rawContent}
        </div>
      `;
      
      contentArea.scrollTop = 0;
      window.scrollTo(0, 0);
    } catch (error) {
      console.error('Failed to load chapter:', error);
      contentArea.innerHTML = '<p>Failed to load chapter content.</p>';
    }
  }
  
  let searchTimeout;
  searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    const query = e.target.value.trim();
    
    if (query.length < 2) {
      searchResults.innerHTML = '';
      return;
    }
    
    searchTimeout = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        const results = await response.json();
        
        if (results.length === 0) {
          searchResults.innerHTML = '<p style="padding: 10px 0; color: #666; font-size: 0.85rem;">No results found</p>';
          return;
        }
        
        searchResults.innerHTML = results.map(r => `
          <div class="search-result-item" data-chapter="${r.chapterId || r.id}">
            <div class="result-type">${r.type}</div>
            <div class="result-title">${r.title}</div>
          </div>
        `).join('');
        
        searchResults.querySelectorAll('.search-result-item').forEach(item => {
          item.addEventListener('click', () => {
            loadChapter(item.dataset.chapter);
            searchInput.value = '';
            searchResults.innerHTML = '';
          });
        });
      } catch (error) {
        console.error('Search error:', error);
      }
    }, 300);
  });
  
  loadTableOfContents();
});
