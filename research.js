(function () {
  const STATUS_FLOW = ['Researching', 'Drafting', 'Submitted', 'Interview', 'Accepted ✨'];
  const OUTREACH_FLOW = ['To Email', 'Emailed', 'Followed Up', 'Replied ✨'];

  const DEFAULT_RESEARCH = {
    programs: [
      { id: 'p1', name: 'Erasmus Mundus — EMAI', type: 'Master’s (Europe)', deadline: '2027-01-15', funding: 'Fully Funded', status: 'Researching' },
      { id: 'p2', name: 'Erasmus Mundus — BDMA', type: 'Master’s (Europe)', deadline: '2027-02-01', funding: 'Fully Funded', status: 'Researching' },
      { id: 'p3', name: 'Mitacs Globalink (GRI)', type: 'Summer 2027 • Canada', deadline: '2026-09-20', funding: 'Funded', status: 'Submitted' },
      { id: 'p4', name: 'EPFL E3 Program', type: 'Summer 2027 • Switzerland', deadline: '2026-12-01', funding: 'Funded', status: 'Drafting' },
      { id: 'p5', name: 'Revolut Data Analyst', type: 'Summer 2027 • Dubai', deadline: '2027-01-31', funding: 'Paid', status: 'Drafting' }
    ],
    milestones: [
      { id: 'm1', text: 'Finalize 6th-sem Bioimpedance literature review', done: false },
      { id: 'm2', text: 'Build & document DSP / Biosignal pipeline on GitHub', done: false },
      { id: 'm3', text: 'Draft core Statement of Purpose (SOP v1)', done: false },
      { id: 'm4', text: 'Update Academic CV with 5th-sem grades & projects', done: false },
      { id: 'm5', text: 'Shortlist 3 professors for Letters of Recommendation', done: false }
    ],
    papers: [
      { id: 'r1', title: 'Bioimpedance Spectroscopy in Wearable Cardiac Monitoring', domain: 'Biosignals / DSP', takeaway: 'Multi-frequency impedance separates respiration from cardiac artifacts.', cited: true }
    ],
    dossier: [
      { id: 'd1', item: 'Academic CV (LaTeX / Clean PDF)', done: false },
      { id: 'd2', item: 'Statement of Purpose (SOP)', done: false },
      { id: 'd3', item: 'Official Transcripts (CGPA 8.36+)', done: false },
      { id: 'd4', item: '3 Letters of Recommendation (LORs)', done: false },
      { id: 'd5', item: 'English Proficiency (IELTS / MOI)', done: false }
    ],
    outreach: [
      { id: 'o1', prof: 'Dr. A. Sharma', uni: 'IIT (BHU) / Target Lab', topic: 'Signal Processing & Biosignals', date: '2026-12-26', status: 'To Email' }
    ]
  };

  function ensureResearch() {
    if (!BloomApp.state.research) {
      BloomApp.state.research = structuredClone(DEFAULT_RESEARCH);
      BloomApp.save();
    }
    return BloomApp.state.research;
  }

  function renderResearch() {
    const root = document.getElementById('view-research');
    if (!root) return;
    const r = ensureResearch();

    const mDone = r.milestones.filter(m => m.done).length;
    const mPct = Math.round((mDone / Math.max(1, r.milestones.length)) * 100);

    root.innerHTML = `
      <!-- 1. Target Programs & Internships -->
      <div class="card research-section">
        <div class="section-head">
          <div>
            <h2>Target Programs & Internships</h2>
            <p class="muted">Click any status pill to advance it through your pipeline.</p>
          </div>
          <button class="primary-btn" id="addProgBtn">+ Add Program</button>
        </div>
        <div class="programs-grid">
          ${r.programs.map(p => `
            <div class="prog-card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                <span class="lex-tag">${p.type}</span>
                <span class="status-badge cycle-prog" data-pid="${p.id}" title="Click to update status">${p.status}</span>
              </div>
              <div class="serif" style="font-size:1.3rem;line-height:1.2;">${p.name}</div>
              <div class="muted" style="font-size:0.8rem;">Deadline: <strong>${p.deadline}</strong> • ${p.funding}</div>
              <div style="margin-top:auto;display:flex;justify-content:flex-end;">
                <button class="pill-btn del-prog" data-del="${p.id}" style="padding:3px 9px;font-size:0.72rem;">Remove</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- 2. Research Milestones + Application Dossier -->
      <div class="research-grid-2">
        <div class="card">
          <div class="section-head" style="margin-bottom:8px;">
            <div>
              <h3>Research & Seminar Milestones</h3>
              <p class="muted">${mDone}/${r.milestones.length} complete (${mPct}%)</p>
            </div>
          </div>
          <div class="bar-track" style="margin-bottom:12px;"><div class="bar-fill" style="width:${mPct}%"></div></div>
          <div class="habit-list" style="margin-top:0;">
            ${r.milestones.map(m => `
              <div class="habit-row ${m.done ? 'done' : ''}" data-mid="${m.id}">
                <span>${m.done ? '✅' : '⬜'} ${m.text}</span>
              </div>
            `).join('')}
          </div>
          <div class="habit-add-row">
            <input type="text" id="newMilestoneInput" class="text-input" placeholder="Add research or seminar milestone..." />
            <button class="primary-btn" id="addMilestoneBtn">+ Add</button>
          </div>
        </div>

        <div class="card">
          <div class="section-head" style="margin-bottom:8px;">
            <div>
              <h3>Application Dossier</h3>
              <p class="muted">Core documents for Master’s & internships.</p>
            </div>
          </div>
          <div class="habit-list" style="margin-top:0;">
            ${r.dossier.map(d => `
              <div class="habit-row ${d.done ? 'done' : ''}" data-did="${d.id}">
                <span>${d.done ? '✅' : '⬜'} ${d.item}</span>
              </div>
            `).join('')}
          </div>
          <div class="habit-add-row">
            <input type="text" id="newDossierInput" class="text-input" placeholder="Add document (e.g. Portfolio PDF)..." />
            <button class="primary-btn" id="addDossierBtn">+ Add</button>
          </div>
        </div>
      </div>

      <!-- 3. Paper Reading Log -->
      <div class="card research-section">
        <div class="section-head">
          <div>
            <h2>Paper Reading Log</h2>
            <p class="muted">Track literature for your 6th-sem seminar & SOP citations.</p>
          </div>
          <button class="primary-btn" id="addPaperBtn">+ Log Paper</button>
        </div>
        <div class="paper-list">
          ${r.papers.length
            ? r.papers.map(pa => `
                <div class="paper-row">
                  <div>
                    <span class="lex-tag">${pa.domain}</span>
                    <div class="serif" style="font-size:1.25rem;margin:2px 0;">${pa.title}</div>
                    <p class="muted">${pa.takeaway}</p>
                  </div>
                  <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end;">
                    <button class="pill-btn toggle-cite" data-rid="${pa.id}" style="padding:4px 10px;font-size:0.75rem;">
                      ${pa.cited ? '📌 Cited ✓' : 'Mark Cited'}
                    </button>
                    <button class="pill-btn del-paper" data-del="${pa.id}" style="padding:3px 9px;font-size:0.72rem;">×</button>
                  </div>
                </div>
              `).join('')
            : `<p class="muted">No papers logged yet. Click + Log Paper as you read for your seminar.</p>`
          }
        </div>
      </div>

      <!-- 4. Professor Outreach & LOR Log -->
      <div class="card">
        <div class="section-head">
          <div>
            <h2>Professor Outreach & LOR Log</h2>
            <p class="muted">Keep track of cold emails, lab inquiries, and follow-ups.</p>
          </div>
          <button class="primary-btn" id="addOutreachBtn">+ Log Outreach</button>
        </div>
        <div class="paper-list">
          ${r.outreach.map(o => `
            <div class="outreach-row">
              <div>
                <strong>${o.prof}</strong> <span class="muted">• ${o.uni}</span>
                <div class="muted" style="font-size:0.8rem;">${o.topic} • ${o.date}</div>
              </div>
              <div style="display:flex;gap:8px;align-items:center;">
                <span class="status-badge cycle-outreach" data-oid="${o.id}">${o.status}</span>
                <button class="pill-btn del-outreach" data-del="${o.id}" style="padding:3px 9px;font-size:0.72rem;">×</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    bindResearchEvents(r);
  }

  function bindResearchEvents(r) {
    // Programs
    document.getElementById('addProgBtn').onclick = () => {
      const name = prompt('Program or Internship name:');
      if (!name) return;
      const type = prompt('Type / Location (e.g. Master’s • Europe):', 'Master’s') || 'Master’s';
      const deadline = prompt('Deadline (YYYY-MM-DD):', '2027-02-15') || 'TBD';
      const funding = prompt('Funding (e.g. Fully Funded / Paid):', 'Fully Funded') || 'Funded';
      r.programs.unshift({ id: 'p' + Date.now(), name: name.trim(), type, deadline, funding, status: 'Researching' });
      BloomApp.save();
      renderResearch();
    };

    document.querySelectorAll('.cycle-prog').forEach(el => {
      el.onclick = () => {
        const p = r.programs.find(x => x.id === el.dataset.pid);
        if (!p) return;
        const idx = (STATUS_FLOW.indexOf(p.status) + 1) % STATUS_FLOW.length;
        p.status = STATUS_FLOW[idx];
        BloomApp.save();
        renderResearch();
      };
    });

    document.querySelectorAll('.del-prog').forEach(btn => {
      btn.onclick = () => {
        r.programs = r.programs.filter(x => x.id !== btn.dataset.del);
        BloomApp.save();
        renderResearch();
      };
    });

    // Milestones
    document.querySelectorAll('[data-mid]').forEach(row => {
      row.onclick = () => {
        const m = r.milestones.find(x => x.id === row.dataset.mid);
        if (!m) return;
        m.done = !m.done;
        BloomApp.addCoins(m.done ? 3 : -3, m.done ? 'Milestone achieved! +3 🪙' : 'Milestone unchecked');
        renderResearch();
      };
    });

    document.getElementById('addMilestoneBtn').onclick = () => {
      const inp = document.getElementById('newMilestoneInput');
      if (!inp.value.trim()) return;
      r.milestones.push({ id: 'm' + Date.now(), text: inp.value.trim(), done: false });
      BloomApp.save();
      renderResearch();
    };

    // Dossier
    document.querySelectorAll('[data-did]').forEach(row => {
      row.onclick = () => {
        const d = r.dossier.find(x => x.id === row.dataset.did);
        if (!d) return;
        d.done = !d.done;
        BloomApp.addCoins(d.done ? 2 : -2, d.done ? 'Dossier item ready! +2 🪙' : 'Unchecked');
        renderResearch();
      };
    });

    document.getElementById('addDossierBtn').onclick = () => {
      const inp = document.getElementById('newDossierInput');
      if (!inp.value.trim()) return;
      r.dossier.push({ id: 'd' + Date.now(), item: inp.value.trim(), done: false });
      BloomApp.save();
      renderResearch();
    };

    // Papers
    document.getElementById('addPaperBtn').onclick = () => {
      const title = prompt('Paper title:');
      if (!title) return;
      const domain = prompt('Domain (e.g. Bioimpedance, Deep Learning, DSP):', 'Biosignals') || 'Research';
      const takeaway = prompt('Key takeaway / method:') || '';
      r.papers.unshift({ id: 'r' + Date.now(), title: title.trim(), domain, takeaway, cited: false });
      BloomApp.addCoins(3, 'Paper logged! +3 🪙');
      renderResearch();
    };

    document.querySelectorAll('.toggle-cite').forEach(btn => {
      btn.onclick = () => {
        const pa = r.papers.find(x => x.id === btn.dataset.rid);
        if (!pa) return;
        pa.cited = !pa.cited;
        BloomApp.save();
        renderResearch();
      };
    });

    document.querySelectorAll('.del-paper').forEach(btn => {
      btn.onclick = () => {
        r.papers = r.papers.filter(x => x.id !== btn.dataset.del);
        BloomApp.save();
        renderResearch();
      };
    });

    // Outreach
    document.getElementById('addOutreachBtn').onclick = () => {
      const prof = prompt('Professor name:');
      if (!prof) return;
      const uni = prompt('University / Lab:') || '';
      const topic = prompt('Research topic / email subject:') || '';
      r.outreach.unshift({ id: 'o' + Date.now(), prof: prof.trim(), uni, topic, date: BloomApp.getTodayKey(), status: 'To Email' });
      BloomApp.save();
      renderResearch();
    };

    document.querySelectorAll('.cycle-outreach').forEach(el => {
      el.onclick = () => {
        const o = r.outreach.find(x => x.id === el.dataset.oid);
        if (!o) return;
        const idx = (OUTREACH_FLOW.indexOf(o.status) + 1) % OUTREACH_FLOW.length;
        o.status = OUTREACH_FLOW[idx];
        BloomApp.save();
        renderResearch();
      };
    });

    document.querySelectorAll('.del-outreach').forEach(btn => {
      btn.onclick = () => {
        r.outreach = r.outreach.filter(x => x.id !== btn.dataset.del);
        BloomApp.save();
        renderResearch();
      };
    });
  }

  document.addEventListener('DOMContentLoaded', renderResearch);
})();