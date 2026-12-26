(function () {
  const FRENCH_DECK = [
    { word: 'Bonjour', phonetic: 'bohn-zhoor', meaning: 'Hello / Good morning', example: 'Bonjour, comment allez-vous ?' },
    { word: 'Merci beaucoup', phonetic: 'mehr-see boh-koo', meaning: 'Thank you very much', example: 'Merci beaucoup pour votre aide.' },
    { word: "S'il vous plaît", phonetic: 'seel voo pleh', meaning: 'Please (formal)', example: "Un café noir, s'il vous plaît." },
    { word: 'Enchanté(e)', phonetic: 'ahn-shahn-tay', meaning: 'Nice to meet you', example: 'Je suis Isma, enchantée !' },
    { word: 'Bonsoir', phonetic: 'bohn-swahr', meaning: 'Good evening', example: 'Bonsoir, passez une belle soirée.' },
    { word: 'Excusez-moi', phonetic: 'ex-kew-zay mwah', meaning: 'Excuse me', example: 'Excusez-moi, où est la bibliothèque ?' },
    { word: 'Je voudrais', phonetic: 'zhuh voo-dreh', meaning: 'I would like', example: 'Je voudrais lire ce livre.' },
    { word: "C'est magnifique", phonetic: 'seh mah-nyee-feek', meaning: 'It is magnificent', example: "Cette lumière d'automne, c'est magnifique." },
    { word: 'À bientôt', phonetic: 'ah byehn-toh', meaning: 'See you soon', example: 'Au revoir et à bientôt !' },
    { word: 'Je comprends', phonetic: 'zhuh kohm-prahn', meaning: 'I understand', example: 'Oui, je comprends très bien.' }
  ];

  const ENGLISH_DECK = [
    { word: 'Pellucid', phonetic: 'puh-LOO-sid', meaning: 'Translucently clear in style or meaning.', example: 'Her pellucid prose made a complex argument feel effortless.' },
    { word: 'Cogent', phonetic: 'KOH-junt', meaning: 'Clear, logical, and convincing.', example: 'She offered a cogent critique of the model’s assumptions.' },
    { word: 'Perspicacious', phonetic: 'pur-spi-KAY-shus', meaning: 'Having a ready insight into and understanding of things.', example: 'A perspicacious observer notices what is left unsaid.' },
    { word: 'Laconic', phonetic: 'luh-KON-ik', meaning: 'Using very few words; concise to the point of mystery.', example: 'His laconic reply carried more weight than a speech.' },
    { word: 'Equanimity', phonetic: 'ee-kwuh-NIM-ih-tee', meaning: 'Mental calmness and composure under pressure.', example: 'She met the viva questions with quiet equanimity.' },
    { word: 'Ineffable', phonetic: 'in-EF-uh-bul', meaning: 'Too great or extreme to be expressed in words.', example: 'There is an ineffable stillness to a library at dusk.' },
    { word: 'Erudite', phonetic: 'ER-yoo-dyte', meaning: 'Having or showing great scholarly knowledge.', example: 'The seminar opened with an erudite overview of biosignals.' },
    { word: 'Nuance', phonetic: 'NOO-ahns', meaning: 'A subtle distinction in meaning, tone, or expression.', example: 'Good articulation depends on respecting nuance.' },
    { word: 'Evanescent', phonetic: 'ev-uh-NES-unt', meaning: 'Soon passing out of sight, memory, or existence.', example: 'Golden hour light is all the more precious for being evanescent.' },
    { word: 'Reticent', phonetic: 'RET-ih-sunt', meaning: 'Not revealing one’s thoughts or feelings readily.', example: 'Though reticent in crowds, she was luminous on the page.' }
  ];

  const LITERARY_QUOTES = [
    { text: '“I am not afraid of storms, for I am learning how to sail my ship.”', author: 'Louisa May Alcott' },
    { text: '“We write to taste life twice, in the moment and in retrospect.”', author: 'Anaïs Nin' },
    { text: '“The soul becomes dyed with the color of its thoughts.”', author: 'Marcus Aurelius' },
    { text: '“There is no gate, no lock, no bolt that you can set upon the freedom of my mind.”', author: 'Virginia Woolf' },
    { text: '“Forever is composed of nows.”', author: 'Emily Dickinson' }
  ];

  const SHAYARI_QUOTES = [
    {
      text: 'Hazaaron khwahishein aisi ki har khwahish pe dam nikle / Bahut nikle mere armaan lekin phir bhi kam nikle.',
      trans: 'A thousand desires, each worth dying for; many were fulfilled, yet still too few.',
      author: 'Mirza Ghalib'
    },
    {
      text: 'Dil-e-nadaan tujhe hua kya hai / Aakhir is dard ki dawa kya hai.',
      trans: 'O naive heart, what has happened to you? What, after all, is the cure for this ache?',
      author: 'Mirza Ghalib'
    },
    {
      text: 'Koi ummeed bar nahi aati / Koi soorat nazar nahi aati.',
      trans: 'No hope comes to fruition; no way forward appears in sight.',
      author: 'Mirza Ghalib'
    }
  ];

  let lexFilter = 'all';
  let lexQuery = '';
  let selectedDate = BloomApp.getTodayKey();

  function speak(text, lang) {
    if (!('speechSynthesis' in window)) return BloomApp.toast('Audio not supported in this browser.');
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = 0.92;
    window.speechSynthesis.speak(u);
  }

  function renderMind() {
    const root = document.getElementById('view-mind');
    if (!root) return;
    const m = BloomApp.state.mind;

    const frDeck = [...FRENCH_DECK, ...(m.customWords || []).filter(w => w.lang === 'fr')];
    const enDeck = [...ENGLISH_DECK, ...(m.customWords || []).filter(w => w.lang === 'en')];

    const fr = frDeck[m.frIndex % frDeck.length];
    const en = enDeck[m.enIndex % enDeck.length];
    const frDone = m.frLearned.includes(fr.word);
    const enDone = m.enMastered.includes(en.word);

    const quotes = m.quoteMode === 'shayari' ? SHAYARI_QUOTES : LITERARY_QUOTES;
    const q = quotes[m.quoteIndex % quotes.length];

    const ref = (m.reflections && m.reflections[selectedDate]) || { gratitude: '', highlight: '' };

    const filteredLex = (m.lexicon || []).filter(item => {
      const matchLang = lexFilter === 'all' || item.lang === lexFilter;
      const matchQ = !lexQuery || item.word.toLowerCase().includes(lexQuery) || item.meaning.toLowerCase().includes(lexQuery);
      return matchLang && matchQ;
    });

    root.innerHTML = `
      <!-- Daily Quote -->
      <div class="card quote-card">
        <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">
          <button class="pill-btn ${m.quoteMode === 'literary' ? 'active' : ''}" id="qLitBtn">📖 Literary</button>
          <button class="pill-btn ${m.quoteMode === 'shayari' ? 'active' : ''}" id="qShayariBtn">🌙 Urdu Shayari</button>
          <button class="pill-btn" id="nextQuoteBtn">Next Quote →</button>
        </div>
        <p class="quote-text">${q.text}</p>
        ${q.trans ? `<p class="quote-trans">${q.trans}</p>` : ''}
        <p class="muted">— ${q.author}</p>
      </div>

      <!-- Dual Word of the Day -->
      <div class="mind-grid-2">
        <!-- French -->
        <div class="card">
          <div class="word-card-head">
            <span class="lex-tag">🇫🇷 Beginner French • ${m.frLearned.length}/${frDeck.length} Learned</span>
            <div>
              <button class="pill-btn" id="prevFr">←</button>
              <button class="pill-btn" id="nextFr">→</button>
            </div>
          </div>
          <div class="word-big">${fr.word}</div>
          <div class="word-phonetic">/${fr.phonetic || ''}/</div>
          <p>${fr.meaning}</p>
          <p class="word-example">${fr.example || ''}</p>
          <div class="word-actions">
            <button class="pill-btn" id="speakFr">🔊 Listen</button>
            <button class="primary-btn" id="learnFr">${frDone ? 'Learned ✓' : 'Mark Learned (+2 🪙)'}</button>
            <button class="pill-btn" id="saveFr">🔖 Save</button>
          </div>
        </div>

        <!-- English -->
        <div class="card">
          <div class="word-card-head">
            <span class="lex-tag">🖋️ Articulation English • ${m.enMastered.length}/${enDeck.length} Mastered</span>
            <div>
              <button class="pill-btn" id="prevEn">←</button>
              <button class="pill-btn" id="nextEn">→</button>
            </div>
          </div>
          <div class="word-big">${en.word}</div>
          <div class="word-phonetic">/${en.phonetic || ''}/</div>
          <p>${en.meaning}</p>
          <p class="word-example">${en.example || ''}</p>
          <div class="word-actions">
            <button class="pill-btn" id="speakEn">🔊 Listen</button>
            <button class="primary-btn" id="learnEn">${enDone ? 'Mastered ✓' : 'Mark Mastered (+2 🪙)'}</button>
            <button class="pill-btn" id="saveEn">🔖 Save</button>
          </div>
        </div>
      </div>

      <!-- Daily Gratitude & Highlight -->
      <div class="card" style="margin-bottom:20px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
          <h3>Daily Reflections</h3>
          <div style="display:flex;align-items:center;gap:8px;">
            <label class="muted" for="refDate">Date:</label>
            <input type="date" id="refDate" class="text-input" value="${selectedDate}" style="width:auto;" />
          </div>
        </div>
        <div class="mind-grid-2" style="margin-bottom:0;">
          <div>
            <strong>🤍 What I'm grateful for today</strong>
            <textarea id="gratitudeBox" class="reflection-area" placeholder="Three quiet things, big or small...">${ref.gratitude || ''}</textarea>
          </div>
          <div>
            <strong>✨ Highlight of the day</strong>
            <textarea id="highlightBox" class="reflection-area" placeholder="The moment worth remembering from today...">${ref.highlight || ''}</textarea>
          </div>
        </div>
        <div style="margin-top:12px;display:flex;justify-content:flex-end;">
          <button class="primary-btn" id="saveRefBtn">Save Reflection (+2 🪙)</button>
        </div>
      </div>

      <!-- Personal Lexicon Vault -->
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <div>
            <h3>My Articulation Bank</h3>
            <p class="muted">Your personal vault of saved French & English words.</p>
          </div>
          <div style="display:flex;gap:8px;">
            <button class="pill-btn" id="addCustomWordBtn">+ Add Custom Word</button>
            <button class="pill-btn" id="importPackBtn">📦 Import Word Pack</button>
          </div>
        </div>

        <div class="lexicon-controls">
          <input type="text" id="lexSearch" class="text-input" placeholder="Search your vault..." value="${lexQuery}" />
          <button class="pill-btn ${lexFilter === 'all' ? 'active' : ''}" data-lf="all">All</button>
          <button class="pill-btn ${lexFilter === 'fr' ? 'active' : ''}" data-lf="fr">French</button>
          <button class="pill-btn ${lexFilter === 'en' ? 'active' : ''}" data-lf="en">English</button>
        </div>

        <div class="lexicon-list">
          ${filteredLex.length
            ? filteredLex.map(item => `
                <div class="lex-item">
                  <span class="lex-tag">${item.lang === 'fr' ? 'French' : 'English'}</span>
                  <div class="serif" style="font-size:1.3rem;margin:2px 0;">${item.word}</div>
                  <p class="muted">${item.meaning}</p>
                </div>
              `).join('')
            : `<p class="muted">No words saved yet—click 🔖 Save on any word above or add your own.</p>`
          }
        </div>
      </div>
    `;

    bindMindEvents(fr, en, frDeck.length, enDeck.length);
  }

  function bindMindEvents(fr, en, frLen, enLen) {
    const m = BloomApp.state.mind;

    document.getElementById('qLitBtn').onclick = () => { m.quoteMode = 'literary'; m.quoteIndex = 0; BloomApp.save(); renderMind(); };
    document.getElementById('qShayariBtn').onclick = () => { m.quoteMode = 'shayari'; m.quoteIndex = 0; BloomApp.save(); renderMind(); };
    document.getElementById('nextQuoteBtn').onclick = () => { m.quoteIndex++; BloomApp.save(); renderMind(); };

    document.getElementById('prevFr').onclick = () => { m.frIndex = (m.frIndex - 1 + frLen) % frLen; BloomApp.save(); renderMind(); };
    document.getElementById('nextFr').onclick = () => { m.frIndex = (m.frIndex + 1) % frLen; BloomApp.save(); renderMind(); };
    document.getElementById('speakFr').onclick = () => speak(fr.word, 'fr-FR');
    document.getElementById('learnFr').onclick = () => {
      if (!m.frLearned.includes(fr.word)) {
        m.frLearned.push(fr.word);
        BloomApp.addCoins(2, `Learned "${fr.word}"! +2 🪙`);
        renderMind();
      }
    };
    document.getElementById('saveFr').onclick = () => saveToVault('fr', fr);

    document.getElementById('prevEn').onclick = () => { m.enIndex = (m.enIndex - 1 + enLen) % enLen; BloomApp.save(); renderMind(); };
    document.getElementById('nextEn').onclick = () => { m.enIndex = (m.enIndex + 1) % enLen; BloomApp.save(); renderMind(); };
    document.getElementById('speakEn').onclick = () => speak(en.word, 'en-GB');
    document.getElementById('learnEn').onclick = () => {
      if (!m.enMastered.includes(en.word)) {
        m.enMastered.push(en.word);
        BloomApp.addCoins(2, `Mastered "${en.word}"! +2 🪙`);
        renderMind();
      }
    };
    document.getElementById('saveEn').onclick = () => saveToVault('en', en);

    // Reflections
    document.getElementById('refDate').onchange = (e) => {
      selectedDate = e.target.value || BloomApp.getTodayKey();
      renderMind();
    };
    document.getElementById('saveRefBtn').onclick = () => {
      if (!m.reflections) m.reflections = {};
      const firstTime = !m.reflections[selectedDate];
      m.reflections[selectedDate] = {
        gratitude: document.getElementById('gratitudeBox').value.trim(),
        highlight: document.getElementById('highlightBox').value.trim()
      };
      if (firstTime) BloomApp.addCoins(2, 'Reflection saved! +2 🪙');
      else { BloomApp.save(); BloomApp.toast('Reflection updated!'); }
    };

    // Lexicon search & filter
    document.getElementById('lexSearch').oninput = (e) => {
      lexQuery = e.target.value.toLowerCase();
      renderMind();
    };
    document.querySelectorAll('[data-lf]').forEach(btn => {
      btn.onclick = () => { lexFilter = btn.dataset.lf; renderMind(); };
    });

    // Add Custom Word
    document.getElementById('addCustomWordBtn').onclick = () => {
      const lang = prompt('Language? Type "fr" for French or "en" for English:', 'en');
      if (!lang) return;
      const word = prompt('Word or phrase:');
      if (!word) return;
      const meaning = prompt('Meaning:') || '';
      const entry = { lang: lang.toLowerCase().startsWith('f') ? 'fr' : 'en', word: word.trim(), meaning: meaning.trim(), example: '' };
      m.customWords = m.customWords || [];
      m.customWords.push(entry);
      saveToVault(entry.lang, entry);
      renderMind();
    };

    // Import Word Pack (JSON array)
    document.getElementById('importPackBtn').onclick = () => {
      const raw = prompt('Paste a Word Pack JSON array (e.g. [{"lang":"fr","word":"Merci","phonetic":"mehr-see","meaning":"Thank you","example":"Merci !"}]):');
      if (!raw) return;
      try {
        const pack = JSON.parse(raw);
        if (!Array.isArray(pack)) throw new Error();
        m.customWords = [...(m.customWords || []), ...pack];
        BloomApp.save();
        BloomApp.toast(`Added ${pack.length} new words to your decks!`);
        renderMind();
      } catch {
        BloomApp.toast('Invalid Word Pack format.');
      }
    };
  }

  function saveToVault(lang, item) {
    const m = BloomApp.state.mind;
    m.lexicon = m.lexicon || [];
    if (m.lexicon.some(x => x.word === item.word)) return BloomApp.toast('Already in your Articulation Bank!');
    m.lexicon.unshift({ lang, word: item.word, meaning: item.meaning });
    BloomApp.save();
    BloomApp.toast(`Saved "${item.word}" to your Articulation Bank!`);
    renderMind();
  }

  document.addEventListener('DOMContentLoaded', renderMind);
})();