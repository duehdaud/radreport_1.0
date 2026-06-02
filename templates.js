// templates.js - Predefined Radiology Templates and Abbreviation Macros

export const DEFAULT_TEMPLATES = {
  cxr_normal: {
    id: "cxr_normal",
    name: "Chest PA - Normal (흉부 단순 촬영 - 정상)",
    modality: "CR",
    studyName: "Chest PA (흉부 단순 촬영)",
    clinicalInfo: "Routine check-up / Screening",
    comparison: "None available.",
    findings: `1. Clear lung fields without active parenchymal lesion.
2. Normal size and shape of cardiothoracic silhouette.
3. Both costophrenic angles are sharp.
4. Bony thorax and surrounding soft tissues are unremarkable.`,
    impression: "Normal Chest Radiograph."
  },
  cxr_pneumonia: {
    id: "cxr_pneumonia",
    name: "Chest PA - Pneumonia (흉부 단순 촬영 - 폐렴)",
    modality: "CR",
    studyName: "Chest PA (흉부 단순 촬영)",
    clinicalInfo: "Cough, sputum, and fever for 3 days",
    comparison: "None.",
    findings: `1. Patchy consolidation and increased opacity in the right lower lung field.
2. Normal size and shape of cardiothoracic silhouette.
3. Blunting of the right costophrenic angle, suggesting mild pleural effusion.
4. Left lung field is clear. Bony thorax is intact.`,
    impression: "Pneumonia, right lower lobe (RLL)."
  },
  brain_ct_normal: {
    id: "brain_ct_normal",
    name: "Brain CT - Normal (두부 CT - 정상)",
    modality: "CT",
    studyName: "Brain CT Non-Contrast (두부 전산화단층촬영 - 비조영)",
    clinicalInfo: "Headache, dizziness",
    comparison: "None.",
    findings: `1. No evidence of acute intracranial hemorrhage, mass effect, or midline shift.
2. Ventricles, sulci, and cisterns are within normal limits for age.
3. Proper differentiation of gray and white matter.
4. Visualized paranasal sinuses and mastoid air cells are clear.
5. No acute skull fracture or extra-axial fluid collection.`,
    impression: "No acute intracranial pathology."
  },
  brain_ct_ich: {
    id: "brain_ct_ich",
    name: "Brain CT - ICH (두부 CT - 뇌실질내출혈)",
    modality: "CT",
    studyName: "Brain CT Non-Contrast (두부 전산화단층촬영 - 비조영)",
    clinicalInfo: "Sudden onset left-sided weakness and altered mental status",
    comparison: "None.",
    findings: `1. A well-defined hyperdense hematoma (approx. 3.5 x 2.8 cm) in the right basal ganglia.
2. Surrounding hypodense peri-lesional edema is noted.
3. Moderate mass effect causing compression of the right lateral ventricle and midline shift of approximately 5 mm to the left.
4. Ventricular system is otherwise unremarkable.
5. No acute bony fracture.`,
    impression: "Acute intracranial hemorrhage (ICH), right basal ganglia."
  },
  abdomen_ct_normal: {
    id: "abdomen_ct_normal",
    name: "Abdomen CT - Normal (복부 CT - 정상)",
    modality: "CT",
    studyName: "Abdomen-Pelvis CT Contrast (복부골반 전산화단층촬영 - 조영)",
    clinicalInfo: "Nonspecific abdominal pain",
    comparison: "None.",
    findings: `1. Liver, spleen, pancreas, kidneys, and adrenal glands show normal size, shape, and enhancement. No focal lesions.
2. No dilatation of intra- or extra-hepatic bile ducts.
3. No wall thickening or abnormal enhancement in the stomach or bowel loops.
4. Appendix is normal in caliber (diameter < 6 mm) without wall thickening or surrounding inflammation.
5. No significant lymphadenopathy or pelvic free fluid.`,
    impression: "Unremarkable Abdomen and Pelvis CT."
  },
  abdomen_ct_app: {
    id: "abdomen_ct_app",
    name: "Abdomen CT - Appendicitis (복부 CT - 충수염)",
    modality: "CT",
    studyName: "Abdomen-Pelvis CT Contrast (복부골반 전산화단층촬영 - 조영)",
    clinicalInfo: "Right lower quadrant (RLQ) abdominal pain and fever",
    comparison: "None.",
    findings: `1. Distended, blind-ending appendix in the right lower quadrant, measuring approximately 9 mm in outer diameter.
2. Enhancing, thickened appendiceal wall with prominent surrounding fat stranding.
3. An appendicolith (approx. 6 mm) is noted at the base of the appendix.
4. Minimal reactive fluid collection in the right paracolic gutter.
5. Liver, spleen, pancreas, and kidneys are unremarkable.`,
    impression: "Acute Appendicitis."
  },
  spine_mr_normal: {
    id: "spine_mr_normal",
    name: "L-Spine MRI - Normal (요추 MRI - 정상)",
    modality: "MR",
    studyName: "Lumbar Spine MRI (요추 자기공명영상)",
    clinicalInfo: "Low back pain",
    comparison: "None.",
    findings: `1. Normal lumbar lordosis and vertebral body heights.
2. Normal signal intensity and hydration of all intervertebral discs.
3. No significant disc herniation, bulging, or extrusion.
4. Spinal canal, lateral recesses, and neural foramina are widely patent.
5. Conus medullaris terminates at L1 level and shows normal signal intensity.`,
    impression: "Normal Lumbar Spine MRI."
  },
  spine_mr_herniation: {
    id: "spine_mr_herniation",
    name: "L-Spine MRI - L4/5 HNP (요추 MRI - 추간판탈출증)",
    modality: "MR",
    studyName: "Lumbar Spine MRI (요추 자기공명영상)",
    clinicalInfo: "Low back pain radiating to right leg",
    comparison: "None.",
    findings: `1. Degenerative disc disease at L4-L5, characterized by loss of disc height and hydration (T2 dehydration).
2. Right posterolateral protrusion/herniation of the L4-L5 disc, compressing the right L5 traversing nerve root in the subarticular recess.
3. Mild posterior bulging of L5-S1 disc without significant neural impingement.
4. Other lumbar levels are unremarkable. Conus medullaris is normal.`,
    impression: "Herniated nucleus pulposus (HNP), right posterolateral, L4-L5."
  }
};

export const DEFAULT_MACROS = {
  ".c": "Chest PA: No active lung lesion. Normal size and shape of cardiothoracic silhouette. Both costophrenic angles are sharp.",
  ".b": "Brain CT: No evidence of acute intracranial hemorrhage, mass effect, or midline shift. Normal ventricles, sulci, and cisterns.",
  ".a": "Abdomen CT: Liver, spleen, pancreas, kidneys show normal attenuation. No acute inflammatory bowel lesions.",
  ".s": "L-Spine MRI: Normal lumbar lordosis. No significant disc herniation, spinal stenosis, or neural foraminal narrowing.",
  ".nc": "No significant change compared to the previous study.",
  ".nll": "No active lung lesion.",
  ".ncm": "Normal cardiothoracic silhouette.",
  ".ns": "Normal study.",
  ".cor": "Correlation with clinical findings and laboratory data is recommended."
};

export const INITIAL_STUDIES = [
  {
    id: "ACC-2026-0001",
    patientId: "PT-82391",
    name: "김영희",
    age: 58,
    gender: "F",
    modality: "CR",
    studyDate: "2026-06-03 08:30",
    studyName: "Chest PA (흉부 단순 촬영)",
    clinicalInfo: "Cough and sputum for 5 days",
    status: "To Read",
    report: null
  },
  {
    id: "ACC-2026-0002",
    patientId: "PT-12498",
    name: "박철수",
    age: 65,
    gender: "M",
    modality: "CT",
    studyDate: "2026-06-03 08:45",
    studyName: "Brain CT Non-Contrast (두부 CT 비조영)",
    clinicalInfo: "Dizziness, acute headache",
    status: "To Read",
    report: null
  },
  {
    id: "ACC-2026-0003",
    patientId: "PT-77291",
    name: "최준혁",
    age: 32,
    gender: "M",
    modality: "CT",
    studyDate: "2026-06-03 09:00",
    studyName: "Abdomen-Pelvis CT (복부골반 CT)",
    clinicalInfo: "RLQ abdominal tenderness and fever",
    status: "Draft",
    report: {
      studyName: "Abdomen-Pelvis CT Contrast",
      clinicalInfo: "RLQ abdominal tenderness and fever",
      comparison: "None.",
      findings: "Distended appendix (outer diameter approx. 8.5 mm) in the right lower quadrant with enhanced wall. Mild fat stranding surrounding the appendix.",
      impression: "Suggestive of acute appendicitis. Further clinical correlation."
    }
  },
  {
    id: "ACC-2026-0004",
    patientId: "PT-49201",
    name: "이지은",
    age: 41,
    gender: "F",
    modality: "MR",
    studyDate: "2026-06-03 09:15",
    studyName: "Lumbar Spine MRI (요추 MRI)",
    clinicalInfo: "Low back pain radiating to left leg",
    status: "To Read",
    report: null
  },
  {
    id: "ACC-2026-0005",
    patientId: "PT-33012",
    name: "정우성",
    age: 52,
    gender: "M",
    modality: "CR",
    studyDate: "2026-06-02 16:30",
    studyName: "Chest PA (흉부 단순 촬영)",
    clinicalInfo: "Routine health screening",
    status: "Approved",
    report: {
      studyName: "Chest PA",
      clinicalInfo: "Routine health screening",
      comparison: "None.",
      findings: "1. Clear lung fields without active parenchymal lesion.\n2. Normal size and shape of cardiothoracic silhouette.\n3. Both costophrenic angles are sharp.",
      impression: "Normal Chest Radiograph.",
      signedBy: "Dr. 안티그라비티 (영상의학과 전문의)",
      signedAt: "2026-06-02 17:15"
    }
  }
];
