import React from 'react';
import ReactDOM from 'react-dom/client';
import { PatientQuestionnaireApp } from './components/patient/PatientQuestionnaireApp';
import './index.css';

(window as any).__MENOPAUSE_PATIENT_MOUNTED__ = true;

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <PatientQuestionnaireApp />
  </React.StrictMode>
);
