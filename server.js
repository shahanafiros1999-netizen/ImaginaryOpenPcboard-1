const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 5000;

app.use(express.static('public'));
app.use(express.json());

function cleanTitle(title) {
  return title
    .replace(/\\&/g, '&')
    .replace(/\\/g, '')
    .trim();
}

function parseLatex(content) {
  const chapters = [];
  const chapterRegex = /\\chapter\{([^}]+)\}/g;
  const sectionRegex = /\\section\{([^}]+)\}/g;
  const subsectionRegex = /\\subsection\*?\{([^}]+)\}/g;
  
  const parts = content.split(/\\chapter\{/);
  
  for (let i = 1; i < parts.length; i++) {
    const part = parts[i];
    const titleEnd = part.indexOf('}');
    const title = part.substring(0, titleEnd);
    const chapterContent = part.substring(titleEnd + 1);
    
    const sections = [];
    const sectionParts = chapterContent.split(/\\section\{/);
    
    for (let j = 1; j < sectionParts.length; j++) {
      const secPart = sectionParts[j];
      const secTitleEnd = secPart.indexOf('}');
      const secTitle = secPart.substring(0, secTitleEnd);
      let secContent = secPart.substring(secTitleEnd + 1);
      
      const nextSection = secContent.search(/\\section\{|\\chapter\{/);
      if (nextSection > 0) {
        secContent = secContent.substring(0, nextSection);
      }
      
      sections.push({
        title: secTitle,
        content: convertLatexToHtml(secContent)
      });
    }
    
    chapters.push({
      id: `chapter-${i}`,
      title: cleanTitle(title),
      sections: sections.map(s => ({ ...s, title: cleanTitle(s.title) })),
      rawContent: convertLatexToHtml(chapterContent)
    });
  }
  
  return chapters;
}

function convertLatexToHtml(latex) {
  let html = latex;
  
  html = html.replace(/\\textbf\{([^}]+)\}/g, '<strong>$1</strong>');
  html = html.replace(/\\textit\{([^}]+)\}/g, '<em>$1</em>');
  html = html.replace(/\\emph\{([^}]+)\}/g, '<em>$1</em>');
  
  html = html.replace(/\\subsection\*?\{([^}]+)\}/g, '<h3>$1</h3>');
  html = html.replace(/\\section\{([^}]+)\}/g, '<h2>$1</h2>');
  
  html = html.replace(/\\begin\{quote\}/g, '<blockquote>');
  html = html.replace(/\\end\{quote\}/g, '</blockquote>');
  
  html = html.replace(/``([^']+)''/g, '"$1"');
  html = html.replace(/`([^']+)'/g, "'$1'");
  
  html = html.replace(/\\\[([^\]]+)\\\]/g, '<div class="math">$1</div>');
  
  html = html.replace(/\\&/g, '&amp;');
  html = html.replace(/\\ /g, ' ');
  html = html.replace(/\\\\|\s\s\n/g, '<br>');
  html = html.replace(/---/g, '—');
  html = html.replace(/--/g, '–');
  
  html = processLists(html);
  
  html = html.replace(/\\[a-zA-Z]+(\[[^\]]*\])?\{[^}]*\}/g, '');
  html = html.replace(/\\[a-zA-Z]+/g, '');
  
  const lines = html.split('\n');
  let result = [];
  let inList = false;
  
  for (let line of lines) {
    line = line.trim();
    if (!line) continue;
    
    if (line.includes('<ul>') || line.includes('<ol>')) inList = true;
    if (line.includes('</ul>') || line.includes('</ol>')) inList = false;
    
    if (line && !line.startsWith('<') && !inList) {
      result.push(`<p>${line}</p>`);
    } else {
      result.push(line);
    }
  }
  
  return result.join('\n');
}

function processLists(text) {
  text = text.replace(/\\begin\{itemize\}([\s\S]*?)\\end\{itemize\}/g, (match, content) => {
    return '<ul>' + processListItems(content) + '</ul>';
  });
  
  text = text.replace(/\\begin\{enumerate\}(\[label=\\arabic\*\.\])?([\s\S]*?)\\end\{enumerate\}/g, (match, label, content) => {
    const listContent = content || label;
    return '<ol>' + processListItems(listContent) + '</ol>';
  });
  
  return text;
}

function processListItems(content) {
  const items = content.split(/\\item\s*/);
  let result = '';
  
  for (let i = 1; i < items.length; i++) {
    let itemContent = items[i].trim();
    itemContent = itemContent.replace(/\n+/g, ' ').trim();
    if (itemContent) {
      result += `<li>${itemContent}</li>`;
    }
  }
  
  return result;
}

let parsedContent = null;

app.get('/api/chapters', (req, res) => {
  try {
    if (!parsedContent) {
      const latexPath = path.join(__dirname, 'attached_assets', 'main_(1)_1765731872843.tex');
      const content = fs.readFileSync(latexPath, 'utf8');
      parsedContent = parseLatex(content);
    }
    
    const toc = parsedContent.map(ch => ({
      id: ch.id,
      title: ch.title,
      sections: ch.sections.map(s => s.title)
    }));
    
    res.json(toc);
  } catch (error) {
    console.error('Error parsing LaTeX:', error);
    res.status(500).json({ error: 'Failed to parse document' });
  }
});

app.get('/api/chapter/:id', (req, res) => {
  try {
    if (!parsedContent) {
      const latexPath = path.join(__dirname, 'attached_assets', 'main_(1)_1765731872843.tex');
      const content = fs.readFileSync(latexPath, 'utf8');
      parsedContent = parseLatex(content);
    }
    
    const chapter = parsedContent.find(ch => ch.id === req.params.id);
    if (chapter) {
      res.json(chapter);
    } else {
      res.status(404).json({ error: 'Chapter not found' });
    }
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to get chapter' });
  }
});

app.get('/api/search', (req, res) => {
  try {
    const query = req.query.q?.toLowerCase();
    if (!query) {
      return res.json([]);
    }
    
    if (!parsedContent) {
      const latexPath = path.join(__dirname, 'attached_assets', 'main_(1)_1765731872843.tex');
      const content = fs.readFileSync(latexPath, 'utf8');
      parsedContent = parseLatex(content);
    }
    
    const results = [];
    parsedContent.forEach(ch => {
      if (ch.title.toLowerCase().includes(query)) {
        results.push({ type: 'chapter', id: ch.id, title: ch.title });
      }
      ch.sections.forEach((sec, idx) => {
        if (sec.title.toLowerCase().includes(query) || sec.content.toLowerCase().includes(query)) {
          results.push({ type: 'section', chapterId: ch.id, sectionIndex: idx, title: sec.title, chapterTitle: ch.title });
        }
      });
    });
    
    res.json(results.slice(0, 20));
  } catch (error) {
    console.error('Error searching:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});
