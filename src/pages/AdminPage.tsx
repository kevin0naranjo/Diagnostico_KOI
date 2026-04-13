import React, { useState, useEffect } from 'react';
import NotesPanel from '../components/NotesPanel';
import ObjectivesTree from '../components/ObjectivesTree';
import DigitalizationPanel from '../components/DigitalizationPanel';

const ENDPOINTS = {
  formulario: 'https://n8n.alliasoft.com/webhook/KOI/formulario',
  analisis: 'https://n8n.alliasoft.com/webhook/KOI/analisis_causal',
  notas: 'https://n8n.alliasoft.com/webhook/KOI/notas',
  arbol: 'https://n8n.alliasoft.com/webhook/KOI/Arbol',
  digitalizacion: 'https://n8n.alliasoft.com/webhook/KOI/digitalizacion_NIST',
};

interface FormResponse {
  row_number?: string;
  area_proceso_reporte?: string;
  fecha_envio?: string;
  nombre_persona?: string;
  causa_principal?: string;
  consecuencia_critica?: string;
  nivel_digitalizacion?: string;
  fuente_informacion?: string;
  beneficio_esperado?: string;
  proceso_problematica?: string;
  comentarios_adicionales?: string;
}

interface AnalysisItem {
  id?: string;
  row_number?: string;
  prioridad?: string;
  categoria?: string;
  descripcion?: string;
  problemas_detectados?: any; // String or Array
  webContentLink?: string;
  webViewLink?: string;
  id_archivo?: string;
}

const AdminPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'formularios' | 'analisis_causal' | 'notas' | 'objetivos' | 'digitalizacion'>('formularios');
  const [formData, setFormData] = useState<FormResponse[]>([]);
  const [analysisData, setAnalysisData] = useState<AnalysisItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error' | 'warning' | ''; message: string }>({
    type: '',
    message: '',
  });
  const [showAllResponses, setShowAllResponses] = useState(false);

  // Image Modal State
  const [modal, setModal] = useState<{ show: boolean; title: string; previewUrl: string; downloadUrl: string }>({
    show: false,
    title: '',
    previewUrl: '',
    downloadUrl: '',
  });

  useEffect(() => {
    document.title = 'Grupo KOI · Panel Admin';
    loadAll();
  }, []);

  const normalizePayload = (payload: any) => {
    if (Array.isArray(payload)) return payload;
    if (payload && Array.isArray(payload.data)) return payload.data;
    if (payload && Array.isArray(payload.items)) return payload.items;
    if (payload && Array.isArray(payload.results)) return payload.results;
    return [];
  };

  const fetchJson = async (url: string, options: RequestInit = {}) => {
    const response = await fetch(url, options);
    const text = await response.text();
    if (!response.ok) throw new Error(text || 'Error en la petición.');
    if (!text) return [];
    try {
      return JSON.parse(text);
    } catch (e) {
      console.error('JSON parse error:', e, text);
      return [];
    }
  };

  const loadAll = async (showMsg = false) => {
    setIsLoading(true);
    setStatus({ type: '', message: '' });
    try {
      const [fData, aData] = await Promise.all([
        fetchJson(ENDPOINTS.formulario, { method: 'GET' }),
        fetchJson(ENDPOINTS.analisis, { method: 'GET' }),
      ]);
      setFormData(normalizePayload(fData));
      setAnalysisData(normalizePayload(aData));
      if (showMsg) setStatus({ type: 'success', message: 'Datos cargados correctamente.' });
    } catch (error) {
      console.error(error);
      setStatus({ type: 'error', message: 'Ocurrió un error cargando la información.' });
    } finally {
      setIsLoading(false);
    }
  };

  const regenerateAnalysis = async () => {
    setIsLoading(true);
    setStatus({ type: 'warning', message: 'Regenerando análisis... por favor espera.' });
    try {
      await fetchJson(ENDPOINTS.analisis, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      // Poll for updates
      let found = false;
      for (let i = 0; i < 5; i++) {
        await new Promise((r) => setTimeout(r, 2200));
        const res = await fetchJson(ENDPOINTS.analisis, { method: 'GET' });
        const data = normalizePayload(res);
        if (data.length > 0) {
          setAnalysisData(data);
          found = true;
          break;
        }
      }
      if (found) {
        setStatus({ type: 'success', message: 'Análisis causal regenerado y actualizado.' });
      } else {
        setStatus({ type: 'warning', message: 'Se lanzó la regeneración, pero no hay resultados nuevos aún.' });
      }
    } catch (error) {
      console.error(error);
      setStatus({ type: 'error', message: 'No se pudo regenerar el análisis.' });
    } finally {
      setIsLoading(false);
    }
  };

  // Helper functions for formatting/parsing
  const formatDate = (val: any) => {
    if (!val) return 'Sin fecha';
    const date = new Date(String(val).trim().replace(' ', 'T'));
    if (isNaN(date.getTime())) return 'Sin fecha';
    return new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  };

  const parseProblemList = (val: any) => {
    if (Array.isArray(val)) return val.filter(Boolean);
    if (!val) return [];
    if (typeof val === 'string') {
      try {
        const p = JSON.parse(val);
        if (Array.isArray(p)) return p.filter(Boolean);
      } catch (e) { }
      return val.split(/\n|•|;(?=\s|$)/).map((s: string) => s.trim()).filter(Boolean);
    }
    return [];
  };

  const priorityClass = (p: string) => {
    const c = p?.toLowerCase() || '';
    if (c.includes('critica') || c.includes('crítica')) return 'priority-critica';
    if (c.includes('alta')) return 'priority-alta';
    return 'priority-media';
  };

  // Google Drive Helpers
  const getDriveFileId = (item: AnalysisItem) => {
    const extractId = (s: any) => {
      if (!s) return '';
      const text = String(s).trim();
      // Handle standard Drive links (files, view, d, id=)
      const match = text.match(/(?:file\/d\/|id=|d\/|open\?id=)([a-zA-Z0-9_-]{25,})/);
      if (match) return match[1];
      // If it looks like a raw ID already (long enough string with no slashes/dots)
      if (text.length >= 25 && !text.includes('/') && !text.includes('.')) return text;
      return '';
    };
    return extractId(item.webContentLink) || extractId(item.webViewLink) || extractId(item.id_archivo) || '';
  };

  const openModal = (title: string, fileId: string) => {
    if (!fileId) return;
    setModal({
      show: true,
      title,
      previewUrl: `https://lh3.googleusercontent.com/d/${fileId}`,
      downloadUrl: `https://drive.google.com/uc?export=download&id=${fileId}`,
    });
    document.body.style.overflow = 'hidden';
  };

  const closeModal = () => {
    setModal({ ...modal, show: false });
    document.body.style.overflow = '';
  };

  return (
    <main className="page page-admin">
      <header className="logo-bar">
        <div className="logo-container">
          <img src="/images/logoKOI.png" alt="Logo KOI" className="logo-primary" />
        </div>
        <img src="/images/logoXactus.png" alt="Logo Xactus" className="logo-secondary" />
      </header>

      <section className="hero">
        <div className="hero-content">
          <h1>Grupo KOI · Diagnóstico digital</h1>
          <p>Visualización de resultados cargados desde los endpoints del formulario y del análisis causal.</p>
        </div>
      </section>

      <section className="shell">
        <div className="toolbar">
          <div className="toolbar-left">
            <h2>Panel de administración</h2>
          </div>
          <div className="actions">
            <button className="btn-secondary" onClick={() => loadAll(true)} disabled={isLoading}>
              {isLoading ? 'Cargando...' : 'Recargar datos'}
            </button>
          </div>
        </div>

        <div className={`status ${status.type} ${status.message ? 'show' : ''}`} style={{ marginBottom: '16px' }}>
          {status.message}
        </div>

        <div className="tabs">
          <button className={`tab-btn ${activeTab === 'formularios' ? 'active' : ''}`} onClick={() => setActiveTab('formularios')}>
            Formularios
          </button>
          <button className={`tab-btn ${activeTab === 'analisis_causal' ? 'active' : ''}`} onClick={() => setActiveTab('analisis_causal')}>
            Análisis causal
          </button>
          <button className={`tab-btn ${activeTab === 'notas' ? 'active' : ''}`} onClick={() => setActiveTab('notas')}>
            Notas
          </button>
          <button className={`tab-btn ${activeTab === 'objetivos' ? 'active' : ''}`} onClick={() => setActiveTab('objetivos')}>
            Árbol de Objetivos
          </button>
          <button className={`tab-btn ${activeTab === 'digitalizacion' ? 'active' : ''}`} onClick={() => setActiveTab('digitalizacion')}>
            Digitalización
          </button>
        </div>

        {/* Tab: Formularios */}
        <section className={`tab-panel ${activeTab === 'formularios' ? 'active' : ''}`}>
          <div className="responses-head">
            <div>
              <h3>Resultados del formulario</h3>
              <p className="muted" style={{ margin: 0 }}>
                {formData.length ? `Registros encontrados: ${formData.length}` : 'Sin registros'}
              </p>
            </div>
            <button className="btn-ghost" onClick={() => setShowAllResponses(!showAllResponses)}>
              {showAllResponses ? 'Ver menos' : 'Ver todas'}
            </button>
          </div>

          <div className="responses-list">
            {(showAllResponses ? formData : formData.slice(0, 6)).map((item, idx) => (
              <article className="response-card" key={idx}>
                <div className="response-top">
                  <h4>{item.row_number ? `#${item.row_number} · ` : ''}{item.area_proceso_reporte || 'Sin área'}</h4>
                  <div className="response-date">{formatDate(item.fecha_envio)}</div>
                </div>
                <div className="chips">
                  {item.nombre_persona && <span className="chip">{item.nombre_persona}</span>}
                  {item.causa_principal && <span className="chip">{item.causa_principal}</span>}
                  {item.consecuencia_critica && <span className="chip">{item.consecuencia_critica}</span>}
                  {item.nivel_digitalizacion && <span className="chip">Nivel {item.nivel_digitalizacion}</span>}
                  {item.fuente_informacion && <span className="chip">{item.fuente_informacion}</span>}
                  {item.beneficio_esperado && <span className="chip">{item.beneficio_esperado}</span>}
                </div>
                {item.proceso_problematica && <p><strong>Problema:</strong> {item.proceso_problematica}</p>}
                {item.comentarios_adicionales && <p><strong>Comentario:</strong> {item.comentarios_adicionales}</p>}
              </article>
            ))}
          </div>

          {formData.length === 0 && !isLoading && (
            <div className="empty-state">
              <h3>No hay formularios disponibles</h3>
              <p>El endpoint del formulario no devolvió registros.</p>
            </div>
          )}
        </section>

        {/* Tab: Análisis Causal */}
        <section className={`tab-panel ${activeTab === 'analisis_causal' ? 'active' : ''}`}>
          <div className="analysis-header">
            <div className="analysis-meta">
              <span className="meta-pill">Registros: {analysisData.length}</span>
            </div>
            <button className="btn-primary" onClick={regenerateAnalysis} disabled={isLoading}>
              {isLoading ? 'Procesando...' : 'Regenerar análisis causal'}
            </button>
          </div>

          <div className="analysis-list">
            {analysisData.sort((a, b) => Number(a.row_number || 0) - Number(b.row_number || 0)).map((item, idx) => {
              const fileId = getDriveFileId(item);
              const problems = parseProblemList(item.problemas_detectados);
              const title = item.categoria || 'Infografía';
              return (
                <article className="analysis-card" key={idx}>
                  <div>
                    <div className="card-head">
                      {item.id && <span className="id-badge">{item.id}</span>}
                      {item.prioridad && <span className={`priority-badge ${priorityClass(item.prioridad)}`}>{item.prioridad}</span>}
                    </div>
                    <h3>{title}</h3>
                    {item.descripcion && <p>{item.descripcion}</p>}
                    <div className="problems-block">
                      <h4>Problemas detectados</h4>
                      {problems.length > 0 ? (
                        <ul className="problems-list">
                          {problems.map((p: string, i: number) => <li key={i}>{p}</li>)}
                        </ul>
                      ) : <div className="muted">No se detallaron problemas.</div>}
                    </div>
                  </div>
                  <div className="image-block">
                    <div className="image-card">
                      <h4>Infografía generada</h4>
                      <div className="image-wrap">
                        {fileId ? (
                          <>
                            <div className="image-overlay-actions">
                              <a className="icon-link" href={`https://drive.google.com/uc?export=download&id=${fileId}`} target="_blank" rel="noreferrer" download title="Descargar">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></svg>
                              </a>
                            </div>
                            <img
                              className="image-preview"
                              src={`https://lh3.googleusercontent.com/d/${fileId}`}
                              alt={title}
                              referrerPolicy="no-referrer"
                              onClick={() => openModal(title, fileId)}
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                // Cycle through fallback formats if the current one fails
                                if (target.src.includes('lh3.googleusercontent')) {
                                  target.src = `https://drive.google.com/thumbnail?id=${fileId}&sz=w1000`;
                                } else if (target.src.includes('thumbnail')) {
                                  target.src = `https://drive.google.com/uc?export=view&id=${fileId}`;
                                }
                              }}
                            />
                          </>
                        ) : <div className="image-placeholder">No hay imagen disponible.</div>}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {analysisData.length === 0 && !isLoading && (
            <div className="empty-state">
              <h3>Aún no hay análisis causal generado</h3>
              <p>Puedes generarlo usando el botón superior.</p>
            </div>
          )}
        </section>

        {/* Tab: Notas */}
        <section className={`tab-panel ${activeTab === 'notas' ? 'active' : ''}`}>
          <NotesPanel endpoint={ENDPOINTS.notas} />
        </section>

        {/* Tab: Árbol de Objetivos */}
        <section className={`tab-panel ${activeTab === 'objetivos' ? 'active' : ''}`}>
          <ObjectivesTree endpoint={ENDPOINTS.arbol} />
        </section>

        {/* Tab: Digitalización */}
        <section className={`tab-panel ${activeTab === 'digitalizacion' ? 'active' : ''}`}>
          <DigitalizationPanel endpoint={ENDPOINTS.digitalizacion} />
        </section>
      </section>

      {/* Image Modal */}
      {modal.show && (
        <div className="modal show" onClick={closeModal}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <h3 className="modal-title">{modal.title}</h3>
              <div className="modal-actions">
                <a className="modal-download" href={modal.downloadUrl} target="_blank" rel="noreferrer" download>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: '16px' }}><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></svg>
                  Descargar
                </a>
                <button className="modal-close" onClick={closeModal}>Cerrar</button>
              </div>
            </div>
            <div className="modal-body">
              <img src={modal.previewUrl} alt="Ampliada" referrerPolicy="no-referrer" />
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default AdminPage;
