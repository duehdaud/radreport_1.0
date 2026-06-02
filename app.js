// app.js - Main Radiology Workstation Logic
import { DEFAULT_TEMPLATES, DEFAULT_MACROS, INITIAL_STUDIES } from './templates.js';

// --- State Management ---
let studies = [];
let activeStudyId = null;
let macros = {};
let docProfile = {
  hospName: "MEDIPLEX MEDICAL CENTER",
  docName: "안티그라비티",
  docDept: "영상의학과 전문의"
};
let annotations = {}; // studyId -> [{x, y}]

// Filters state
let currentModalityFilter = 'ALL';
let currentStatusFilter = 'ALL';
let searchQuery = '';

// Session statistics
let sessionTurnaroundTimes = [142, 185, 95]; // sample seconds
let activeStudyStartTime = null;

// --- DOM Cache ---
const elements = {
  // Stats
  statToRead: document.getElementById('stat-to-read'),
  statDrafts: document.getElementById('stat-drafts'),
  statApproved: document.getElementById('stat-approved'),
  statTat: document.getElementById('stat-tat'),
  
  // Header Dr Profile
  hdrDocName: document.getElementById('hdr-doc-name'),
  hdrDocDept: document.getElementById('hdr-doc-dept'),
  
  // Filters & Search
  worklistSearch: document.getElementById('worklist-search'),
  modalityFilters: document.getElementById('modality-filters'),
  statusFilters: document.getElementById('status-filters'),
  worklistContainer: document.getElementById('worklist-list-container'),
  
  // Editor inputs
  templateSelect: document.getElementById('template-select'),
  inputStudyName: document.getElementById('input-study-name'),
  inputClinicalInfo: document.getElementById('input-clinical-info'),
  inputComparison: document.getElementById('input-comparison'),
  inputFindings: document.getElementById('input-findings'),
  inputImpression: document.getElementById('input-impression'),
  editPatientInfo: document.getElementById('edit-patient-info'),
  editPatientId: document.getElementById('edit-patient-id'),
  editStudyName: document.getElementById('edit-study-name'),
  
  // Preview
  prevHospName: document.getElementById('prev-hosp-name'),
  prevPtId: document.getElementById('prev-pt-id'),
  prevPtName: document.getElementById('prev-pt-name'),
  prevPtAgeGender: document.getElementById('prev-pt-age-gender'),
  prevStudyDate: document.getElementById('prev-study-date'),
  prevStudyName: document.getElementById('prev-study-name'),
  prevAccNo: document.getElementById('prev-acc-no'),
  prevClinicalInfo: document.getElementById('prev-clinical-info'),
  prevComparison: document.getElementById('prev-comparison'),
  prevFindings: document.getElementById('prev-findings'),
  prevImpression: document.getElementById('prev-impression'),
  prevSignatureName: document.getElementById('prev-signature-name'),
  prevSignatureTime: document.getElementById('prev-signature-time'),
  previewWrapperCard: document.getElementById('preview-wrapper-card'),
  
  // Action Buttons
  saveDraftBtn: document.getElementById('save-draft-btn'),
  approveBtn: document.getElementById('approve-btn'),
  copyClipboardBtn: document.getElementById('copy-clipboard-btn'),
  printBtn: document.getElementById('print-btn'),
  unlockReportBtn: document.getElementById('unlock-report-btn'),
  addPatientBtn: document.getElementById('add-patient-btn'),
  saveTemplateBtn: document.getElementById('save-template-btn'),
  settingsBtn: document.getElementById('settings-btn'),
  userProfileTrigger: document.getElementById('user-profile-trigger'),
  themeToggleBtn: document.getElementById('theme-toggle-btn'),
  
  // Visualizer
  visualizerContainer: document.getElementById('visualizer-container'),
  visualizerActiveType: document.getElementById('visualizer-active-type'),
  
  // Modals
  addPatientModal: document.getElementById('add-patient-modal'),
  closeAddPatientModal: document.getElementById('close-add-patient-modal'),
  cancelAddPatient: document.getElementById('cancel-add-patient'),
  saveAddPatient: document.getElementById('save-add-patient'),
  newPtName: document.getElementById('new-pt-name'),
  newPtAge: document.getElementById('new-pt-age'),
  newPtGender: document.getElementById('new-pt-gender'),
  newPtModality: document.getElementById('new-pt-modality'),
  newStudyNameInput: document.getElementById('new-study-name-input'),
  newClinicalInfoInput: document.getElementById('new-clinical-info-input'),
  
  // Settings Modal
  settingsModal: document.getElementById('settings-modal'),
  closeSettingsModal: document.getElementById('close-settings-modal'),
  cancelSettings: document.getElementById('cancel-settings'),
  saveSettings: document.getElementById('save-settings'),
  settingsHospName: document.getElementById('settings-hosp-name'),
  settingsDocName: document.getElementById('settings-doc-name'),
  settingsDocDept: document.getElementById('settings-doc-dept'),
  settingsMacrosContainer: document.getElementById('settings-macros-container'),
  addNewMacroRowBtn: document.getElementById('add-new-macro-row-btn'),
  
  // Toast
  toastContainer: document.getElementById('toast-overlay-container')
};

// --- Initialization ---
function init() {
  loadLocalStorage();
  setupEventListeners();
  renderTemplateSelector();
  updateStats();
  renderWorklist();
  
  // Select first item by default if available
  if (studies.length > 0) {
    selectStudy(studies[0].id);
  }
  
  // Set default theme
  const savedTheme = localStorage.getItem('theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeIcons(savedTheme);
  
  showToast("라드포트 프로 워크스테이션이 로드되었습니다.", "success");
}

// --- Local Storage Hydration ---
function loadLocalStorage() {
  // Load studies
  const savedStudies = localStorage.getItem('studies');
  if (savedStudies) {
    studies = JSON.parse(savedStudies);
  } else {
    studies = INITIAL_STUDIES;
    localStorage.setItem('studies', JSON.stringify(studies));
  }

  // Load macros
  const savedMacros = localStorage.getItem('macros');
  if (savedMacros) {
    macros = JSON.parse(savedMacros);
  } else {
    macros = DEFAULT_MACROS;
    localStorage.setItem('macros', JSON.stringify(macros));
  }

  // Load doc profile
  const savedProfile = localStorage.getItem('docProfile');
  if (savedProfile) {
    docProfile = JSON.parse(savedProfile);
  } else {
    localStorage.setItem('docProfile', JSON.stringify(docProfile));
  }
  updateDocProfileDisplay();

  // Load annotations
  const savedAnnotations = localStorage.getItem('annotations');
  if (savedAnnotations) {
    annotations = JSON.parse(savedAnnotations);
  } else {
    annotations = {};
  }
}

function saveStudiesToStorage() {
  localStorage.setItem('studies', JSON.stringify(studies));
  updateStats();
}

function updateDocProfileDisplay() {
  elements.hdrDocName.textContent = `Dr. ${docProfile.docName}`;
  elements.hdrDocDept.textContent = docProfile.docDept;
  elements.prevHospName.textContent = docProfile.hospName;
  elements.prevSignatureName.textContent = `Dr. ${docProfile.docName} (${docProfile.docDept})`;
}

// --- Event Listeners ---
function setupEventListeners() {
  // Search & Filter change
  elements.worklistSearch.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderWorklist();
  });

  elements.modalityFilters.addEventListener('click', (e) => {
    if (e.target.classList.contains('filter-tag')) {
      elements.modalityFilters.querySelectorAll('.filter-tag').forEach(t => t.classList.remove('active'));
      e.target.classList.add('active');
      currentModalityFilter = e.target.dataset.modality;
      renderWorklist();
    }
  });

  elements.statusFilters.addEventListener('click', (e) => {
    if (e.target.classList.contains('filter-tag')) {
      elements.statusFilters.querySelectorAll('.filter-tag').forEach(t => t.classList.remove('active'));
      e.target.classList.add('active');
      currentStatusFilter = e.target.dataset.status;
      renderWorklist();
    }
  });

  // Editor Real-time Sync
  const inputs = [
    elements.inputStudyName,
    elements.inputClinicalInfo,
    elements.inputComparison,
    elements.inputFindings,
    elements.inputImpression
  ];
  inputs.forEach(input => {
    input.addEventListener('input', () => {
      updatePreview();
      // Auto-save draft on input (debounced in real app, here we do it on change)
      updateStudyDataLocally(false);
    });
  });

  // Macro Auto-Expansion Key Listeners
  elements.inputFindings.addEventListener('keydown', handleMacroKeydown);
  elements.inputImpression.addEventListener('keydown', handleMacroKeydown);

  // Template select trigger
  elements.templateSelect.addEventListener('change', handleTemplateSelect);

  // Buttons actions
  elements.saveDraftBtn.addEventListener('click', () => {
    updateStudyDataLocally(true);
    showToast("판독 초안이 임시저장되었습니다.", "success");
  });

  elements.approveBtn.addEventListener('click', approveAndSignReport);
  
  elements.unlockReportBtn.addEventListener('click', () => {
    unlockReport();
  });

  elements.copyClipboardBtn.addEventListener('click', copyReportToClipboard);
  elements.printBtn.addEventListener('click', () => {
    window.print();
  });

  elements.saveTemplateBtn.addEventListener('click', saveAsCustomTemplate);

  // Modals management
  elements.addPatientBtn.addEventListener('click', () => {
    elements.addPatientModal.classList.add('active');
  });
  
  const closePatientModal = () => {
    elements.addPatientModal.classList.remove('active');
    // Clear inputs
    elements.newPtName.value = '';
    elements.newPtAge.value = '';
    elements.newStudyNameInput.value = '';
    elements.newClinicalInfoInput.value = '';
  };
  elements.closeAddPatientModal.addEventListener('click', closePatientModal);
  elements.cancelAddPatient.addEventListener('click', closePatientModal);
  elements.saveAddPatient.addEventListener('click', saveNewPatient);

  // Settings Modal management
  const openSettings = () => {
    elements.settingsHospName.value = docProfile.hospName;
    elements.settingsDocName.value = docProfile.docName;
    elements.settingsDocDept.value = docProfile.docDept;
    renderSettingsMacros();
    elements.settingsModal.classList.add('active');
  };
  elements.settingsBtn.addEventListener('click', openSettings);
  elements.userProfileTrigger.addEventListener('click', openSettings);

  const closeSettingsModal = () => {
    elements.settingsModal.classList.remove('active');
  };
  elements.closeSettingsModal.addEventListener('click', closeSettingsModal);
  elements.cancelSettings.addEventListener('click', closeSettingsModal);
  elements.saveSettings.addEventListener('click', saveSettingsProfileAndMacros);
  elements.addNewMacroRowBtn.addEventListener('click', addNewMacroRow);

  // Theme Toggle
  elements.themeToggleBtn.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcons(newTheme);
    showToast(`테마가 ${newTheme === 'dark' ? '다크' : '라이트'} 모드로 전환되었습니다.`, "success");
  });
}

function updateThemeIcons(theme) {
  if (theme === 'dark') {
    document.getElementById('theme-icon-dark').style.display = 'block';
    document.getElementById('theme-icon-light').style.display = 'none';
  } else {
    document.getElementById('theme-icon-dark').style.display = 'none';
    document.getElementById('theme-icon-light').style.display = 'block';
  }
}

// --- Stats Counter ---
function updateStats() {
  const toRead = studies.filter(s => s.status === 'To Read').length;
  const drafts = studies.filter(s => s.status === 'Draft').length;
  const approved = studies.filter(s => s.status === 'Approved').length;

  elements.statToRead.textContent = toRead;
  elements.statDrafts.textContent = drafts;
  elements.statApproved.textContent = approved;

  // Average turnaround time (TAT) calculation
  if (sessionTurnaroundTimes.length > 0) {
    const avgSec = Math.round(sessionTurnaroundTimes.reduce((a,b) => a+b, 0) / sessionTurnaroundTimes.length);
    const mins = Math.floor(avgSec / 60);
    const secs = avgSec % 60;
    elements.statTat.textContent = mins > 0 ? `${mins}분 ${secs}초` : `${secs}초`;
  } else {
    elements.statTat.textContent = "-";
  }
}

// --- Render Worklist ---
function renderWorklist() {
  elements.worklistContainer.innerHTML = '';
  
  const filtered = studies.filter(study => {
    // Search query filter
    const matchesSearch = 
      study.name.includes(searchQuery) || 
      study.patientId.includes(searchQuery) ||
      study.studyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      study.id.includes(searchQuery);

    // Modality filter
    const matchesModality = currentModalityFilter === 'ALL' || study.modality === currentModalityFilter;

    // Status filter
    const matchesStatus = currentStatusFilter === 'ALL' || study.status === currentStatusFilter;

    return matchesSearch && matchesModality && matchesStatus;
  });

  if (filtered.length === 0) {
    elements.worklistContainer.innerHTML = `
      <div style="padding: 40px 20px; text-align: center; color: var(--text-muted); font-size: 0.8rem;">
        검색 조건에 맞는 대기 환자가 없습니다.
      </div>
    `;
    return;
  }

  filtered.forEach(study => {
    const card = document.createElement('div');
    card.className = `patient-card ${study.id === activeStudyId ? 'active' : ''}`;
    card.dataset.id = study.id;
    
    // Status text translation
    let statusText = "미판독";
    if (study.status === 'Draft') statusText = "임시저장";
    if (study.status === 'Approved') statusText = "서명완료";

    card.innerHTML = `
      <div class="patient-header">
        <div class="patient-name-id">
          <div class="patient-name">${study.name} <span class="patient-meta">(${study.age}/${study.gender})</span></div>
          <div class="patient-meta" style="font-family: var(--font-mono); margin-top: 2px;">ID: ${study.patientId}</div>
        </div>
        <span class="status-badge ${study.status.toLowerCase().replace(' ', '')}">${statusText}</span>
      </div>
      <div class="study-details">
        <div>
          <span class="study-modality">${study.modality}</span>
          <span>${study.studyName}</span>
        </div>
        <div class="study-date">${study.studyDate}</div>
      </div>
    `;

    card.addEventListener('click', () => selectStudy(study.id));
    elements.worklistContainer.appendChild(card);
  });
}

// --- Select Study ---
function selectStudy(studyId) {
  activeStudyId = studyId;
  activeStudyStartTime = Date.now(); // benchmark time for TAT tracking
  
  // Highlight card
  elements.worklistContainer.querySelectorAll('.patient-card').forEach(card => {
    if (card.dataset.id === studyId) {
      card.classList.add('active');
    } else {
      card.classList.remove('active');
    }
  });

  const study = studies.find(s => s.id === studyId);
  if (!study) return;

  // Render Editor Header Info
  elements.editPatientInfo.textContent = `${study.name} (${study.age}/${study.gender})`;
  elements.editPatientId.textContent = study.patientId;
  elements.editStudyName.textContent = study.studyName;

  // Load Form Data
  if (study.report) {
    elements.inputStudyName.value = study.report.studyName || study.studyName;
    elements.inputClinicalInfo.value = study.report.clinicalInfo || study.clinicalInfo;
    elements.inputComparison.value = study.report.comparison || "";
    elements.inputFindings.value = study.report.findings || "";
    elements.inputImpression.value = study.report.impression || "";
  } else {
    // Seeding default initial values if completely fresh to save doctor time
    elements.inputStudyName.value = study.studyName;
    elements.inputClinicalInfo.value = study.clinicalInfo;
    elements.inputComparison.value = "None.";
    elements.inputFindings.value = "";
    elements.inputImpression.value = "";
    
    // Auto load normal template to accelerate workflows
    autoLoadInitialTemplate(study.modality);
  }

  // Lock check
  if (study.status === 'Approved') {
    lockEditor(true, study.report);
  } else {
    lockEditor(false);
  }

  // Inject Visual interactive schema based on modality
  renderVisualizer(study.modality);
  
  // Refresh live document preview
  updatePreview();
}

function autoLoadInitialTemplate(modality) {
  // Auto select template matching modality for efficiency
  let tKey = "";
  if (modality === 'CR') tKey = 'cxr_normal';
  if (modality === 'CT') tKey = 'brain_ct_normal';
  if (modality === 'MR') tKey = 'spine_mr_normal';
  
  if (tKey && DEFAULT_TEMPLATES[tKey]) {
    const temp = DEFAULT_TEMPLATES[tKey];
    elements.inputFindings.value = temp.findings;
    elements.inputImpression.value = temp.impression;
    elements.templateSelect.value = tKey;
  } else {
    elements.templateSelect.value = "";
  }
}

// --- Toggle Locks ---
function lockEditor(lock, reportData = null) {
  const inputs = [
    elements.inputStudyName,
    elements.inputClinicalInfo,
    elements.inputComparison,
    elements.inputFindings,
    elements.inputImpression,
    elements.templateSelect,
    elements.saveTemplateBtn,
    elements.saveDraftBtn,
    elements.approveBtn
  ];

  inputs.forEach(input => {
    if (input) input.disabled = lock;
  });

  if (lock) {
    elements.previewWrapperCard.classList.add('locked');
    if (reportData) {
      elements.prevSignatureTime.textContent = `Approved Date: ${reportData.signedAt}`;
      elements.prevSignatureName.textContent = reportData.signedBy;
    }
  } else {
    elements.previewWrapperCard.classList.remove('locked');
    elements.prevSignatureTime.textContent = "Approved Date: -";
    elements.prevSignatureName.textContent = `Dr. ${docProfile.docName} (${docProfile.docDept})`;
  }
}

// --- Render Template Selector ---
function renderTemplateSelector() {
  elements.templateSelect.innerHTML = '<option value="">-- 직접 입력 / 템플릿 선택 --</option>';
  
  // Custom templates first
  const customTemplates = JSON.parse(localStorage.getItem('customTemplates') || '{}');
  const customKeys = Object.keys(customTemplates);
  
  if (customKeys.length > 0) {
    const optGroupCustom = document.createElement('optgroup');
    optGroupCustom.label = "사용자 지정 커스텀 템플릿";
    customKeys.forEach(key => {
      const opt = document.createElement('option');
      opt.value = `custom_${key}`;
      opt.textContent = customTemplates[key].name;
      optGroupCustom.appendChild(opt);
    });
    elements.templateSelect.appendChild(optGroupCustom);
  }

  // Predefined default templates sorted by modality
  const categories = {
    'CR': '단순 촬영 (CR/X-ray)',
    'CT': '전산화단층촬영 (CT)',
    'MR': '자기공명영상 (MRI)'
  };

  Object.keys(categories).forEach(mod => {
    const optGroup = document.createElement('optgroup');
    optGroup.label = categories[mod];
    
    Object.keys(DEFAULT_TEMPLATES).forEach(key => {
      const temp = DEFAULT_TEMPLATES[key];
      if (temp.modality === mod) {
        const opt = document.createElement('option');
        opt.value = key;
        opt.textContent = temp.name;
        optGroup.appendChild(opt);
      }
    });
    
    elements.templateSelect.appendChild(optGroup);
  });
}

function handleTemplateSelect(e) {
  const val = e.target.value;
  if (!val) return;

  let template = null;
  if (val.startsWith('custom_')) {
    const key = val.replace('custom_', '');
    const customTemplates = JSON.parse(localStorage.getItem('customTemplates') || '{}');
    template = customTemplates[key];
  } else {
    template = DEFAULT_TEMPLATES[val];
  }

  if (template) {
    elements.inputStudyName.value = template.studyName || elements.inputStudyName.value;
    elements.inputClinicalInfo.value = template.clinicalInfo || elements.inputClinicalInfo.value;
    elements.inputComparison.value = template.comparison || "None.";
    elements.inputFindings.value = template.findings;
    elements.inputImpression.value = template.impression;
    
    // Clear pins since we loaded a fresh template
    if (activeStudyId) {
      annotations[activeStudyId] = [];
      localStorage.setItem('annotations', JSON.stringify(annotations));
      const pinsGroup = elements.visualizerContainer.querySelector('.pins-group');
      if (pinsGroup) pinsGroup.innerHTML = '';
    }

    updatePreview();
    updateStudyDataLocally(false);
    showToast("템플릿이 성공적으로 적용되었습니다.", "success");
  }
}

// Save current editor state as a custom template
function saveAsCustomTemplate() {
  const name = prompt("새 커스텀 템플릿 이름을 입력해 주세요:");
  if (!name) return;

  const key = 'tmpl_' + Date.now();
  const customTemplates = JSON.parse(localStorage.getItem('customTemplates') || '{}');
  
  // Find current modality
  const study = studies.find(s => s.id === activeStudyId);
  const modality = study ? study.modality : 'CR';

  customTemplates[key] = {
    id: key,
    name: name,
    modality: modality,
    studyName: elements.inputStudyName.value,
    clinicalInfo: elements.inputClinicalInfo.value,
    comparison: elements.inputComparison.value,
    findings: elements.inputFindings.value,
    impression: elements.inputImpression.value
  };

  localStorage.setItem('customTemplates', JSON.stringify(customTemplates));
  renderTemplateSelector();
  elements.templateSelect.value = `custom_${key}`;
  showToast(`'${name}' 템플릿이 저장되었습니다.`, "success");
}

// --- Macro Auto-Expansion Core Engine ---
function handleMacroKeydown(e) {
  if (e.key === ' ' || e.key === 'Tab') {
    const textarea = e.target;
    const val = textarea.value;
    const start = textarea.selectionStart;

    // Fetch substring prior to cursor
    const textBefore = val.substring(0, start);
    // Grab last word token using whitespace or newline separator
    const words = textBefore.split(/[\s\n\r]+/);
    const lastWord = words[words.length - 1];

    if (lastWord && lastWord.startsWith('.') && macros[lastWord]) {
      e.preventDefault();
      const expandedText = macros[lastWord];
      
      // Calculate token location replacement bounds
      const replacementStart = textBefore.length - lastWord.length;
      const newTextBefore = textBefore.substring(0, replacementStart) + expandedText;
      const textAfter = val.substring(start);

      textarea.value = newTextBefore + textAfter;

      // Adjust cursor caret location nicely
      const newCursorPos = newTextBefore.length;
      textarea.setSelectionRange(newCursorPos, newCursorPos);

      // Re-trigger previews & storage updates
      updatePreview();
      updateStudyDataLocally(false);
      showToast(`치환 성공: ${lastWord} → ${expandedText.substring(0, 15)}...`, "success");
    }
  }
}

// --- Live Preview Renderer ---
function updatePreview() {
  const activeStudy = studies.find(s => s.id === activeStudyId);
  if (!activeStudy) return;

  elements.prevPtId.textContent = activeStudy.patientId;
  elements.prevPtName.textContent = activeStudy.name;
  elements.prevPtAgeGender.textContent = `${activeStudy.age} / ${activeStudy.gender}`;
  elements.prevStudyDate.textContent = activeStudy.studyDate;
  elements.prevAccNo.textContent = activeStudy.id;

  elements.prevStudyName.textContent = elements.inputStudyName.value || activeStudy.studyName;
  elements.prevClinicalInfo.textContent = elements.inputClinicalInfo.value || "None.";
  elements.prevComparison.textContent = elements.inputComparison.value || "None.";
  
  // Format findings and impression with clean line breaks
  elements.prevFindings.textContent = elements.inputFindings.value || "No specific finding.";
  elements.prevImpression.textContent = elements.inputImpression.value || "No abnormal findings.";
}

// --- Local Storage Patient State Sync ---
function updateStudyDataLocally(forceSave = false) {
  if (!activeStudyId) return;

  const idx = studies.findIndex(s => s.id === activeStudyId);
  if (idx === -1) return;

  // Capture report data
  const reportObj = {
    studyName: elements.inputStudyName.value,
    clinicalInfo: elements.inputClinicalInfo.value,
    comparison: elements.inputComparison.value,
    findings: elements.inputFindings.value,
    impression: elements.inputImpression.value
  };

  // If status is approved, keep the signature
  if (studies[idx].status === 'Approved') {
    reportObj.signedBy = studies[idx].report.signedBy;
    reportObj.signedAt = studies[idx].report.signedAt;
  }

  studies[idx].report = reportObj;

  // Update status from To Read to Draft if user is typing
  if (studies[idx].status === 'To Read' && (reportObj.findings || reportObj.impression)) {
    studies[idx].status = 'Draft';
  }

  saveStudiesToStorage();
  
  if (forceSave) {
    renderWorklist();
  }
}

// --- Approve & Sign Report ---
function approveAndSignReport() {
  if (!activeStudyId) return;

  const idx = studies.findIndex(s => s.id === activeStudyId);
  if (idx === -1) return;

  if (!elements.inputFindings.value.trim()) {
    showToast("판독 소견이 비어있어 최종 서명을 할 수 없습니다.", "error");
    return;
  }

  const confirmApprove = confirm("이 판독문을 최종 승인하고 디지털 서명하시겠습니까?\n승인 시 더 이상 수정할 수 없도록 잠금 처리됩니다.");
  if (!confirmApprove) return;

  // Sign date format: YYYY-MM-DD HH:mm:ss
  const now = new Date();
  const dateStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')} ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}`;

  studies[idx].status = 'Approved';
  studies[idx].report = {
    studyName: elements.inputStudyName.value,
    clinicalInfo: elements.inputClinicalInfo.value,
    comparison: elements.inputComparison.value,
    findings: elements.inputFindings.value,
    impression: elements.inputImpression.value,
    signedBy: `Dr. ${docProfile.docName} (${docProfile.docDept})`,
    signedAt: dateStr
  };

  // Turnaround benchmarking stats
  if (activeStudyStartTime) {
    const elapsedSeconds = Math.round((Date.now() - activeStudyStartTime) / 1000);
    sessionTurnaroundTimes.push(elapsedSeconds);
    activeStudyStartTime = null;
  }

  saveStudiesToStorage();
  lockEditor(true, studies[idx].report);
  updatePreview();
  renderWorklist();
  showToast("판독서가 서명 및 승인 완료되었습니다.", "success");
}

function unlockReport() {
  if (!activeStudyId) return;

  const idx = studies.findIndex(s => s.id === activeStudyId);
  if (idx === -1) return;

  const confirmUnlock = confirm("이 판독문의 서명을 취소하고 다시 잠금 해제하시겠습니까?\n상태가 '임시저장'으로 전환됩니다.");
  if (!confirmUnlock) return;

  studies[idx].status = 'Draft';
  // Delete signature metadata
  delete studies[idx].report.signedBy;
  delete studies[idx].report.signedAt;

  saveStudiesToStorage();
  lockEditor(false);
  updatePreview();
  renderWorklist();
  showToast("판독서 잠금이 해제되었습니다. 다시 편집이 가능합니다.", "success");
}

// --- Copy Structured Clinical text to clipboard ---
function copyReportToClipboard() {
  const activeStudy = studies.find(s => s.id === activeStudyId);
  if (!activeStudy) return;

  const studyName = elements.inputStudyName.value || activeStudy.studyName;
  const clinicalInfo = elements.inputClinicalInfo.value || "None.";
  const comparison = elements.inputComparison.value || "None.";
  const findings = elements.inputFindings.value || "No specific finding.";
  const impression = elements.inputImpression.value || "No abnormal findings.";

  // Format clean EMR-ready copy layout
  let clipboardText = `==================================================
RADIOLOGY READING REPORT
${docProfile.hospName}
==================================================
Patient ID     : ${activeStudy.patientId}
Patient Name   : ${activeStudy.name}
Age / Gender   : ${activeStudy.age} / ${activeStudy.gender}
Study Date     : ${activeStudy.studyDate}
Study Name     : ${studyName}
Accession No   : ${activeStudy.id}
--------------------------------------------------
[CLINICAL INFORMATION]
${clinicalInfo}

[COMPARISON]
${comparison}

[FINDINGS]
${findings}

[IMPRESSION]
${impression}
--------------------------------------------------
Reported By: Dr. ${docProfile.docName} (${docProfile.docDept})`;

  if (activeStudy.status === 'Approved' && activeStudy.report.signedAt) {
    clipboardText += `\nApproved Date: ${activeStudy.report.signedAt} (Electronically Signed)`;
  }
  clipboardText += `\n==================================================`;

  navigator.clipboard.writeText(clipboardText).then(() => {
    showToast("판독문 텍스트가 클립보드에 복사되었습니다.", "success");
  }).catch(err => {
    console.error('Failed to copy: ', err);
    showToast("클립보드 복사에 실패했습니다.", "error");
  });
}

// --- Add Patient Modal ---
function saveNewPatient() {
  const name = elements.newPtName.value.trim();
  const age = parseInt(elements.newPtAge.value);
  const gender = elements.newPtGender.value;
  const modality = elements.newPtModality.value;
  const studyName = elements.newStudyNameInput.value.trim();
  const clinicalInfo = elements.newClinicalInfoInput.value.trim();

  if (!name || isNaN(age) || !studyName) {
    showToast("환자명, 나이, 검사명은 필수 입력 값입니다.", "error");
    return;
  }

  // Create ACC accession number format
  const nextIdx = studies.length + 1;
  const accNo = `ACC-2026-${String(nextIdx).padStart(4, '0')}`;
  const patientId = `PT-${Math.floor(10000 + Math.random() * 90000)}`;

  const now = new Date();
  const dateStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')} ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;

  const newStudy = {
    id: accNo,
    patientId: patientId,
    name: name,
    age: age,
    gender: gender,
    modality: modality,
    studyDate: dateStr,
    studyName: studyName,
    clinicalInfo: clinicalInfo || "Nonspecific",
    status: "To Read",
    report: null
  };

  studies.unshift(newStudy); // Insert at top
  saveStudiesToStorage();
  renderWorklist();
  
  // Close and load newly created patient
  elements.addPatientModal.classList.remove('active');
  selectStudy(accNo);
  
  // Reset values
  elements.newPtName.value = '';
  elements.newPtAge.value = '';
  elements.newStudyNameInput.value = '';
  elements.newClinicalInfoInput.value = '';

  showToast(`새 환자 '${name}' 검사가 등록되었습니다.`, "success");
}

// --- Settings Profile & Macros Modal ---
function renderSettingsMacros() {
  elements.settingsMacrosContainer.innerHTML = '';
  Object.keys(macros).forEach(trigger => {
    const row = createMacroSettingsRow(trigger, macros[trigger]);
    elements.settingsMacrosContainer.appendChild(row);
  });
}

function createMacroSettingsRow(trigger, replacement) {
  const row = document.createElement('div');
  row.className = 'macro-list-item';
  row.innerHTML = `
    <input type="text" class="macro-trigger" value="${trigger}" placeholder=".shortcut" style="width: 100px;">
    <input type="text" class="macro-replacement" value="${replacement}" placeholder="대체될 판독 소견 또는 결론 구문을 적으세요.">
    <button class="theme-toggle delete-macro-row-btn" style="border: none; color: #ef4444; background: rgba(239, 68, 68, 0.05);">
      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"/>
        <line x1="6" y1="6" x2="18" y2="18"/>
      </svg>
    </button>
  `;

  row.querySelector('.delete-macro-row-btn').addEventListener('click', () => {
    row.remove();
  });

  return row;
}

function addNewMacroRow() {
  const row = createMacroSettingsRow("", "");
  elements.settingsMacrosContainer.appendChild(row);
  elements.settingsMacrosContainer.scrollTop = elements.settingsMacrosContainer.scrollHeight;
}

function saveSettingsProfileAndMacros() {
  const hospName = elements.settingsHospName.value.trim();
  const docName = elements.settingsDocName.value.trim();
  const docDept = elements.settingsDocDept.value.trim();

  if (!hospName || !docName || !docDept) {
    showToast("기관명, 의사성명, 직급은 필수 항목입니다.", "error");
    return;
  }

  // Save profile
  docProfile = { hospName, docName, docDept };
  localStorage.setItem('docProfile', JSON.stringify(docProfile));
  updateDocProfileDisplay();

  // Save macros
  const updatedMacros = {};
  const rows = elements.settingsMacrosContainer.querySelectorAll('.macro-list-item');
  let valid = true;

  rows.forEach(row => {
    const trigger = row.querySelector('.macro-trigger').value.trim();
    const replacement = row.querySelector('.macro-replacement').value.trim();

    if (trigger && replacement) {
      if (!trigger.startsWith('.')) {
        showToast("단축 매크로는 마침표('.')로 시작해야 합니다. (예: .n)", "error");
        valid = false;
        return;
      }
      updatedMacros[trigger] = replacement;
    }
  });

  if (!valid) return;

  macros = updatedMacros;
  localStorage.setItem('macros', JSON.stringify(macros));

  elements.settingsModal.classList.remove('active');
  updatePreview();
  showToast("프로필 및 매크로 단축키 사전이 업데이트되었습니다.", "success");
}

// --- Interactive Medical Schema SVGs ---
function renderVisualizer(modality) {
  // Select active schema type label
  let visualTitle = "Generic Scheme";
  let svgContent = "";

  if (modality === 'CR') {
    visualTitle = "Chest PA";
    svgContent = `
      <svg viewBox="0 0 240 240" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="240" height="240" fill="#030712" rx="8"/>
        <!-- Spine backbone -->
        <rect x="114" y="20" width="12" height="200" rx="3" fill="#1f2937" opacity="0.4"/>
        
        <!-- Rib cage boundaries -->
        <path d="M40 70 C 40 40, 200 40, 200 70 C 215 130, 205 200, 190 220 C 120 230, 120 230, 50 220 C 35 200, 25 130, 40 70 Z" stroke="#374151" stroke-width="2.5" fill="none"/>
        
        <!-- Right Lung (Anatomical Right = Left side of image) -->
        <path class="schema-hotspot" data-region="Right Upper Lung" data-finding="- RUL opacity is increased, suggesting consolidation." d="M50 70 C 55 50, 110 50, 110 70 V 130 H 50 Z" fill="rgba(6, 182, 212, 0.08)" stroke="#06b6d4" stroke-width="1.5" stroke-dasharray="3 2"/>
        <text x="58" y="90" fill="#06b6d4" font-size="7" font-weight="600" opacity="0.6">Rt. Upper</text>
        
        <path class="schema-hotspot" data-region="Right Lower Lung" data-finding="- Increased focal density at the right lower lung field." d="M50 135 H 110 V 205 C 100 212, 60 215, 50 205 Z" fill="rgba(6, 182, 212, 0.08)" stroke="#06b6d4" stroke-width="1.5" stroke-dasharray="3 2"/>
        <text x="58" y="160" fill="#06b6d4" font-size="7" font-weight="600" opacity="0.6">Rt. Lower</text>

        <!-- Left Lung (Anatomical Left = Right side of image) -->
        <path class="schema-hotspot" data-region="Left Upper Lung" data-finding="- Left upper lung field shows patchy alveolar infiltrates." d="M130 70 C 130 50, 185 50, 190 70 V 130 H 130 Z" fill="rgba(6, 182, 212, 0.08)" stroke="#06b6d4" stroke-width="1.5" stroke-dasharray="3 2"/>
        <text x="142" y="90" fill="#06b6d4" font-size="7" font-weight="600" opacity="0.6">Lt. Upper</text>
        
        <path class="schema-hotspot" data-region="Left Lower Lung" data-finding="- Decreased transparency at the left lower lung zone, with blunting of the costophrenic angle." d="M130 135 H 190 V 205 C 180 215, 140 212, 130 205 Z" fill="rgba(6, 182, 212, 0.08)" stroke="#06b6d4" stroke-width="1.5" stroke-dasharray="3 2"/>
        <text x="142" y="160" fill="#06b6d4" font-size="7" font-weight="600" opacity="0.6">Lt. Lower</text>
        
        <!-- Heart Cardiothoracic Silhouette -->
        <path class="schema-hotspot" data-region="Heart" data-finding="- Cardiomegaly: CT ratio is prominent." d="M98 128 C 98 128, 120 128, 130 128 C 158 128, 165 170, 142 198 C 122 208, 98 202, 98 168 Z" fill="rgba(239, 68, 68, 0.08)" stroke="#ef4444" stroke-width="1.5" stroke-dasharray="3 2"/>
        <text x="110" y="155" fill="#ef4444" font-size="8" font-weight="700" opacity="0.7">HEART</text>

        <!-- Dynamic Pins Group -->
        <g class="pins-group"></g>
      </svg>
    `;
  } else if (modality === 'CT') {
    visualTitle = "Brain Axial CT";
    svgContent = `
      <svg viewBox="0 0 240 240" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="240" height="240" fill="#030712" rx="8"/>
        <!-- Skull Ring -->
        <circle cx="120" cy="120" r="85" stroke="#4b5563" stroke-width="5" fill="none"/>
        <circle cx="120" cy="120" r="81" stroke="#cbd5e1" stroke-width="3" fill="#111827"/>
        
        <!-- Right Hemisphere (Left of image) -->
        <path class="schema-hotspot" data-region="Right Frontal Lobe" data-finding="- Right frontal lobe density changes are suspicious of acute ischemic stroke." d="M120 44 C 80 44, 52 74, 52 120 H 120 Z" fill="rgba(6, 182, 212, 0.08)" stroke="#06b6d4" stroke-width="1.5" stroke-dasharray="3 2"/>
        <text x="65" y="85" fill="#06b6d4" font-size="7" font-weight="600" opacity="0.6">Rt. Frontal</text>
        
        <path class="schema-hotspot" data-region="Right Basal Ganglia" data-finding="- A localized high density hematoma is visible in the right basal ganglia." d="M85 120 C 85 95, 95 95, 120 120 Z" fill="rgba(168, 85, 247, 0.08)" stroke="#a855f7" stroke-width="1.5" stroke-dasharray="3 2"/>
        <text x="90" y="112" fill="#a855f7" font-size="6" font-weight="700" opacity="0.7">Rt.BG</text>
        
        <path class="schema-hotspot" data-region="Right Occipital Lobe" data-finding="- Attenuation changes are noted at the right occipital lobe." d="M52 120 C 52 166, 80 196, 120 196 V 120 Z" fill="rgba(6, 182, 212, 0.08)" stroke="#06b6d4" stroke-width="1.5" stroke-dasharray="3 2"/>
        <text x="65" y="165" fill="#06b6d4" font-size="7" font-weight="600" opacity="0.6">Rt. Occipital</text>

        <!-- Left Hemisphere (Right of image) -->
        <path class="schema-hotspot" data-region="Left Frontal Lobe" data-finding="- Edematous changes in the left frontal lobe." d="M120 44 C 160 44, 188 74, 188 120 H 120 Z" fill="rgba(6, 182, 212, 0.08)" stroke="#06b6d4" stroke-width="1.5" stroke-dasharray="3 2"/>
        <text x="135" y="85" fill="#06b6d4" font-size="7" font-weight="600" opacity="0.6">Lt. Frontal</text>
        
        <path class="schema-hotspot" data-region="Left Basal Ganglia" data-finding="- Tiny focal lacunar infarction is noted in the left basal ganglia." d="M155 120 C 155 95, 145 95, 120 120 Z" fill="rgba(168, 85, 247, 0.08)" stroke="#a855f7" stroke-width="1.5" stroke-dasharray="3 2"/>
        <text x="126" y="112" fill="#a855f7" font-size="6" font-weight="700" opacity="0.7">Lt.BG</text>
        
        <path class="schema-hotspot" data-region="Left Occipital Lobe" data-finding="- Ischemic infarction is suspected at the left occipital lobe." d="M188 120 C 188 166, 160 196, 120 196 V 120 Z" fill="rgba(6, 182, 212, 0.08)" stroke="#06b6d4" stroke-width="1.5" stroke-dasharray="3 2"/>
        <text x="135" y="165" fill="#06b6d4" font-size="7" font-weight="600" opacity="0.6">Lt. Occipital</text>
        
        <!-- Ventricles -->
        <path class="schema-hotspot" data-region="Ventricles" data-finding="- Ventriculomegaly: Lateral ventricles are enlarged." d="M110 110 C 110 95, 95 85, 120 95 C 145 85, 130 95, 130 110 C 130 125, 120 135, 120 120 C 120 135, 110 125, 110 110 Z" fill="rgba(245, 158, 11, 0.08)" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="3 2"/>
        <text x="110" y="132" fill="#f59e0b" font-size="6" font-weight="700" opacity="0.8">VENT</text>
        
        <g class="pins-group"></g>
      </svg>
    `;
  } else if (modality === 'MR') {
    visualTitle = "L-Spine MRI";
    svgContent = `
      <svg viewBox="0 0 240 240" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="240" height="240" fill="#030712" rx="8"/>
        <!-- Spinal canal cord -->
        <path d="M145 15 L 145 225" stroke="#1e293b" stroke-width="16"/>
        <path d="M145 15 L 145 225" stroke="#475569" stroke-width="6" opacity="0.5"/>
        
        <!-- Lumbar Vertebrae body stack blocks L1-L5 -->
        <rect class="schema-hotspot" data-region="L1 Vertebra" data-finding="- L1: Vertebral body height is preserved." x="65" y="25" width="45" height="22" rx="2" fill="rgba(255,255,255,0.03)" stroke="#374151" stroke-width="1.5"/>
        <text x="80" y="38" fill="#64748b" font-size="7" font-weight="700">L1</text>
        
        <rect class="schema-hotspot" data-region="L2 Vertebra" data-finding="- L2: Normal signal intensity of vertebral segment." x="65" y="58" width="45" height="22" rx="2" fill="rgba(255,255,255,0.03)" stroke="#374151" stroke-width="1.5"/>
        <text x="80" y="71" fill="#64748b" font-size="7" font-weight="700">L2</text>
        
        <rect class="schema-hotspot" data-region="L3 Vertebra" data-finding="- L3: Degenerative bone marrow signals." x="65" y="91" width="45" height="22" rx="2" fill="rgba(255,255,255,0.03)" stroke="#374151" stroke-width="1.5"/>
        <text x="80" y="104" fill="#64748b" font-size="7" font-weight="700">L3</text>
        
        <rect class="schema-hotspot" data-region="L4 Vertebra" data-finding="- L4: Unremarkable vertebral segment." x="65" y="124" width="45" height="22" rx="2" fill="rgba(255,255,255,0.03)" stroke="#374151" stroke-width="1.5"/>
        <text x="80" y="137" fill="#64748b" font-size="7" font-weight="700">L4</text>
        
        <rect class="schema-hotspot" data-region="L5 Vertebra" data-finding="- L5: Endplate degeneration is noted." x="65" y="157" width="45" height="22" rx="2" fill="rgba(255,255,255,0.03)" stroke="#374151" stroke-width="1.5"/>
        <text x="80" y="170" fill="#64748b" font-size="7" font-weight="700">L5</text>
        
        <path class="schema-hotspot" data-region="Sacrum" data-finding="- S1: Sacral segment is intact." d="M65 190 H 110 V 215 H 65 Z" fill="rgba(255,255,255,0.03)" stroke="#374151" stroke-width="1.5"/>
        <text x="80" y="205" fill="#64748b" font-size="7" font-weight="700">S1</text>

        <!-- Spinal Discs (Intervertebral) -->
        <rect class="schema-hotspot" data-region="L1-2 Disc" data-finding="- L1-2: Well preserved disc height and hydration." x="65" y="49" width="45" height="7" rx="1.5" fill="rgba(6, 182, 212, 0.1)" stroke="#06b6d4" stroke-width="1.2" stroke-dasharray="2 1"/>
        <rect class="schema-hotspot" data-region="L2-3 Disc" data-finding="- L2-3: Unremarkable disc protrusion." x="65" y="82" width="45" height="7" rx="1.5" fill="rgba(6, 182, 212, 0.1)" stroke="#06b6d4" stroke-width="1.2" stroke-dasharray="2 1"/>
        
        <!-- Bulging Disc L3-4 -->
        <rect class="schema-hotspot" data-region="L3-4 Disc" data-finding="- L3-4: Diffuse disc bulging compressing the anterior thecal sac." x="65" y="115" width="51" height="7" rx="1.5" fill="rgba(245, 158, 11, 0.1)" stroke="#f59e0b" stroke-width="1.2" stroke-dasharray="2 1"/>
        
        <!-- Herniated Disc L4-5 -->
        <rect class="schema-hotspot" data-region="L4-5 Disc" data-finding="- L4-5: Herniated nucleus pulposus (HNP) protrusion narrowing the subarticular recess." x="65" y="148" width="55" height="7" rx="1.5" fill="rgba(239, 68, 68, 0.1)" stroke="#ef4444" stroke-width="1.2" stroke-dasharray="2 1"/>
        
        <rect class="schema-hotspot" data-region="L5-S1 Disc" data-finding="- L5-S1: Mild degenerative narrowing of the disc space." x="65" y="181" width="45" height="7" rx="1.5" fill="rgba(6, 182, 212, 0.1)" stroke="#06b6d4" stroke-width="1.2" stroke-dasharray="2 1"/>

        <g class="pins-group"></g>
      </svg>
    `;
  } else {
    visualTitle = "Unspecified Modality";
    svgContent = `
      <svg viewBox="0 0 240 240" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="240" height="240" fill="#030712" rx="8"/>
        <!-- Fallback body outline -->
        <path d="M70 40 C 90 20, 150 20, 170 40 C 190 70, 190 170, 170 200 C 150 220, 90 220, 70 200 C 50 170, 50 70, 70 40 Z" stroke="#374151" stroke-width="2" fill="none"/>
        <text x="75" y="125" fill="#64748b" font-size="8">Generic Assessment</text>
        <circle class="schema-hotspot" data-region="Target lesion" data-finding="- A localized anomaly is detected at the anatomical hotspot." cx="120" cy="80" r="15" fill="rgba(6, 182, 212, 0.1)" stroke="#06b6d4" stroke-width="1.5" stroke-dasharray="3 2"/>
        <g class="pins-group"></g>
      </svg>
    `;
  }

  elements.visualizerActiveType.textContent = visualTitle;
  elements.visualizerContainer.innerHTML = svgContent;

  // Add click listener for visual annotations
  const svgEl = elements.visualizerContainer.querySelector('svg');
  if (svgEl) {
    svgEl.addEventListener('click', handleSchemaClick);
    
    // Redraw existing pins for this study if any
    const pinsGroup = svgEl.querySelector('.pins-group');
    if (pinsGroup && activeStudyId && annotations[activeStudyId]) {
      annotations[activeStudyId].forEach(pin => {
        drawPin(pinsGroup, pin.x, pin.y);
      });
    }
  }
}

function handleSchemaClick(e) {
  // If report is approved (locked), block annotations click
  const activeStudy = studies.find(s => s.id === activeStudyId);
  if (activeStudy && activeStudy.status === 'Approved') {
    return;
  }

  // Check if click was on a hotspot
  const target = e.target.closest('.schema-hotspot');
  if (!target) return;

  const findingText = target.dataset.finding;
  const regionName = target.dataset.region;

  // Calculate coordinates relative to SVG's viewBox (240x240)
  const svg = e.currentTarget;
  const rect = svg.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * 240;
  const y = ((e.clientY - rect.top) / rect.height) * 240;

  // Store coordinates in state
  if (!annotations[activeStudyId]) {
    annotations[activeStudyId] = [];
  }
  annotations[activeStudyId].push({ x, y });
  localStorage.setItem('annotations', JSON.stringify(annotations));

  // Draw Pin
  const pinsGroup = svg.querySelector('.pins-group');
  if (pinsGroup) {
    drawPin(pinsGroup, x, y);
  }

  // Append clinical findings text into the findings textarea
  const txtarea = elements.inputFindings;
  const currentVal = txtarea.value;
  
  if (currentVal.trim() === "") {
    txtarea.value = findingText;
  } else {
    // Add finding on a new line
    txtarea.value = currentVal.trim() + "\n" + findingText;
  }

  // Update preview
  updatePreview();
  updateStudyDataLocally(false);
  showToast(`스키마 선택: [${regionName}] 소견이 추가되었습니다.`, "success");
}

function drawPin(group, cx, cy) {
  const pin = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  pin.setAttribute("cx", cx);
  pin.setAttribute("cy", cy);
  pin.setAttribute("r", 5);
  pin.setAttribute("class", "schema-pin");
  pin.setAttribute("fill", "#ef4444");
  pin.setAttribute("stroke", "#ffffff");
  pin.setAttribute("stroke-width", "1.5");
  group.appendChild(pin);
}

// --- Toast Alerts ---
function showToast(message, type = "success") {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  // Icon depending on type
  let iconSvg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
      <polyline points="22 4 12 14.01 9 11.01"/>
    </svg>
  `;
  if (type === 'error') {
    iconSvg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"/>
        <line x1="15" y1="9" x2="9" y2="15"/>
        <line x1="9" y1="9" x2="15" y2="15"/>
      </svg>
    `;
  }

  toast.innerHTML = `${iconSvg} <span>${message}</span>`;
  elements.toastContainer.appendChild(toast);

  // Fade out and remove toast after 3.5s
  setTimeout(() => {
    toast.style.transition = "opacity 0.5s ease, transform 0.5s ease";
    toast.style.opacity = "0";
    toast.style.transform = "translateX(50px)";
    setTimeout(() => toast.remove(), 500);
  }, 3000);
}

// --- Initialize App ---
document.addEventListener('DOMContentLoaded', init);
