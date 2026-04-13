import React, { useState, useEffect } from 'react';

const WEBHOOK_URL = 'https://n8n.alliasoft.com/webhook/KOI/formulario';

interface FormData {
  nombre_persona: string;
  area_proceso_reporte: string;
  proceso_problematica: string;
  causa_principal: string;
  causa_principal_otro: string;
  consecuencia_critica: string;
  consecuencia_critica_otro: string;
  nivel_digitalizacion: string;
  fuente_informacion: string;
  fuente_informacion_otro: string;
  beneficio_esperado: string;
  beneficio_esperado_otro: string;
  comentarios_adicionales: string;
}

const initialFormState: FormData = {
  nombre_persona: '',
  area_proceso_reporte: '',
  proceso_problematica: '',
  causa_principal: '',
  causa_principal_otro: '',
  consecuencia_critica: '',
  consecuencia_critica_otro: '',
  nivel_digitalizacion: '',
  fuente_informacion: '',
  fuente_informacion_otro: '',
  beneficio_esperado: '',
  beneficio_esperado_otro: '',
  comentarios_adicionales: '',
};

const FormPage: React.FC = () => {
  const [formData, setFormData] = useState<FormData>(initialFormState);
  const [status, setStatus] = useState<{ type: 'success' | 'error' | ''; message: string }>({
    type: '',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Formulario Diagnóstico KOI';
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleRadioChange = (name: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const getSelectedValue = (fieldName: keyof FormData, otherFieldName: keyof FormData) => {
    const value = formData[fieldName].trim();
    if (value === 'Otro') {
      return formData[otherFieldName].trim();
    }
    return value;
  };

  const validateOtros = () => {
    const otros: Array<[keyof FormData, keyof FormData, string]> = [
      ['causa_principal', 'causa_principal_otro', 'Debes escribir la causa principal en “Otro”.'],
      ['consecuencia_critica', 'consecuencia_critica_otro', 'Debes escribir la consecuencia crítica en “Otro”.'],
      ['fuente_informacion', 'fuente_informacion_otro', 'Debes escribir la fuente de información en “Otro”.'],
      ['beneficio_esperado', 'beneficio_esperado_otro', 'Debes escribir el beneficio esperado en “Otro”.'],
    ];

    for (const [campo, campoOtro, mensaje] of otros) {
      if (formData[campo] === 'Otro' && !formData[campoOtro].trim()) {
        setStatus({ type: 'error', message: mensaje });
        return false;
      }
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus({ type: '', message: '' });

    // Basic validation for required fields
    if (!formData.proceso_problematica || !formData.causa_principal || !formData.consecuencia_critica || !formData.nivel_digitalizacion || !formData.fuente_informacion || !formData.beneficio_esperado) {
      setStatus({ type: 'error', message: 'Por favor completa los campos obligatorios antes de enviar.' });
      return;
    }

    if (!validateOtros()) return;

    setIsSubmitting(true);

    const payload = {
      empresa: 'Grupo KOI',
      nombre_persona: formData.nombre_persona.trim(),
      area_proceso_reporte: formData.area_proceso_reporte.trim(),
      proceso_problematica: formData.proceso_problematica.trim(),

      causa_principal: getSelectedValue('causa_principal', 'causa_principal_otro'),
      causa_principal_opcion: formData.causa_principal,
      causa_principal_otro: formData.causa_principal_otro.trim(),

      consecuencia_critica: getSelectedValue('consecuencia_critica', 'consecuencia_critica_otro'),
      consecuencia_critica_opcion: formData.consecuencia_critica,
      consecuencia_critica_otro: formData.consecuencia_critica_otro.trim(),

      nivel_digitalizacion: formData.nivel_digitalizacion,

      fuente_informacion: getSelectedValue('fuente_informacion', 'fuente_informacion_otro'),
      fuente_informacion_opcion: formData.fuente_informacion,
      fuente_informacion_otro: formData.fuente_informacion_otro.trim(),

      beneficio_esperado: getSelectedValue('beneficio_esperado', 'beneficio_esperado_otro'),
      beneficio_esperado_opcion: formData.beneficio_esperado,
      beneficio_esperado_otro: formData.beneficio_esperado_otro.trim(),

      comentarios_adicionales: formData.comentarios_adicionales.trim(),
      fecha_envio: new Date().toISOString(),
    };

    try {
      const response = await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) throw new Error('No se pudo enviar el formulario.');

      setStatus({ type: 'success', message: 'Formulario enviado correctamente.' });
      setFormData(initialFormState);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      console.error(error);
      setStatus({ type: 'error', message: 'Ocurrió un error al enviar el formulario.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setFormData(initialFormState);
    setStatus({ type: '', message: '' });
  };

  return (
    <main className="page">
      <header className="logo-bar">
        <div className="logo-container">
          <img src="/images/logoKOI.png" alt="Logo KOI" className="logo-primary" />
        </div>
        <img src="/images/logoXactus.png" alt="Logo Xactus" className="logo-secondary" />
      </header>

      <section className="hero">
        <div className="hero-content">
          <h1>Grupo KOI · Diagnóstico digital</h1>
        </div>
      </section>

      <section className="shell">
        <form onSubmit={handleSubmit}>
          <section className="section">
            <div className="section-head">
              <h2 className="section-title">Datos opcionales del reporte</h2>
              <p className="section-desc">
                Estos campos ayudan a identificar quién reporta y desde qué área o proceso se está realizando el diagnóstico.
              </p>
            </div>

            <div className="grid-2">
              <div className="field">
                <label className="label" htmlFor="nombre_persona">Nombre de la persona</label>
                <input
                  id="nombre_persona"
                  name="nombre_persona"
                  type="text"
                  placeholder="Nombre (opcional)"
                  value={formData.nombre_persona}
                  onChange={handleChange}
                />
              </div>

              <div className="field">
                <label className="label" htmlFor="area_proceso_reporte">Área / proceso del reporte</label>
                <input
                  id="area_proceso_reporte"
                  name="area_proceso_reporte"
                  type="text"
                  placeholder="Ej: Compras, Talento Humano, Presupuestación, Inmobiliaria..."
                  value={formData.area_proceso_reporte}
                  onChange={handleChange}
                />
              </div>
            </div>
          </section>

          <section className="section">
            <div className="section-head">
              <h2 className="section-title">1. Identificación del foco</h2>
              <p className="section-desc">Describe el proceso o la problemática principal que deseas reportar.</p>
            </div>

            <div className="field">
              <label className="label" htmlFor="proceso_problematica">
                <span className="required-dot"></span>
                Proceso o problemática
              </label>
              <input
                id="proceso_problematica"
                name="proceso_problematica"
                type="text"
                placeholder="Ej: Presupuestación manual, compras descentralizadas, soporte por WhatsApp..."
                required
                value={formData.proceso_problematica}
                onChange={handleChange}
              />
            </div>
          </section>

          <section className="section">
            <div className="section-head">
              <h2 className="section-title">2. Análisis de causa raíz</h2>
              <p className="section-desc">
                Selecciona la causa que consideras más relevante hoy. Si no aplica ninguna, marca “Otro” y escríbela.
              </p>
            </div>

            <fieldset>
              <div className="options">
                {[
                  { id: 'causa_fragmentacion', val: 'Fragmentación', title: 'Fragmentación', desc: 'Los sistemas no se comunican entre sí.' },
                  { id: 'causa_inconsistencia', val: 'Inconsistencia', title: 'Inconsistencia', desc: 'Hay datos duplicados o con formatos distintos en múltiples archivos.' },
                  { id: 'causa_centralizacion', val: 'Centralización humana', title: 'Centralización humana', desc: 'El proceso depende del conocimiento de una sola persona o de muy pocas.' },
                  { id: 'causa_desconexion', val: 'Desconexión operativa', title: 'Desconexión operativa', desc: 'No hay trazabilidad real entre etapas del proceso.' },
                  { id: 'causa_otro_radio', val: 'Otro', title: 'Otro', desc: 'Escribe una causa diferente a las anteriores.' },
                ].map((opt) => (
                  <div className="option-card" key={opt.id}>
                    <input
                      className="option-input"
                      type="radio"
                      id={opt.id}
                      name="causa_principal"
                      value={opt.val}
                      checked={formData.causa_principal === opt.val}
                      onChange={() => handleRadioChange('causa_principal', opt.val)}
                      required
                    />
                    <label className="option-label" htmlFor={opt.id}>
                      <span className="option-bullet"></span>
                      <div className="option-content">
                        <span className="option-title">{opt.title}</span>
                        <span className="option-text">{opt.desc}</span>
                        {opt.val === 'Otro' && (
                          <div className={`other-field ${formData.causa_principal === 'Otro' ? 'show' : ''}`}>
                            <input
                              id="causa_principal_otro"
                              name="causa_principal_otro"
                              type="text"
                              placeholder="Escribe aquí otra causa principal..."
                              value={formData.causa_principal_otro}
                              onChange={handleChange}
                            />
                          </div>
                        )}
                      </div>
                    </label>
                  </div>
                ))}
              </div>
            </fieldset>
          </section>

          <section className="section">
            <div className="section-head">
              <h2 className="section-title">3. Magnitud del impacto</h2>
              <p className="section-desc">
                Selecciona la consecuencia más crítica si el problema continúa. Si no aplica ninguna, marca “Otro” y escríbela.
              </p>
            </div>

            <fieldset>
              <div className="options">
                {[
                  { id: 'impacto_perdida', val: 'Pérdida financiera', title: 'Pérdida financiera', desc: 'Sobrecostos, vacancia, errores de facturación o pérdidas económicas.' },
                  { id: 'impacto_reprocesos', val: 'Reprocesos', title: 'Reprocesos', desc: 'Se pierde demasiado tiempo validando, corrigiendo o repitiendo tareas.' },
                  { id: 'impacto_escalabilidad', val: 'Riesgo de escalabilidad', title: 'Riesgo de escalabilidad', desc: 'El área no soportaría un aumento fuerte de demanda o proyectos.' },
                  { id: 'impacto_incertidumbre', val: 'Incertidumbre', title: 'Incertidumbre', desc: 'Las decisiones se toman sin datos confiables o con demasiada intuición.' },
                  { id: 'impacto_otro_radio', val: 'Otro', title: 'Otro', desc: 'Escribe una consecuencia diferente a las anteriores.' },
                ].map((opt) => (
                  <div className="option-card" key={opt.id}>
                    <input
                      className="option-input"
                      type="radio"
                      id={opt.id}
                      name="consecuencia_critica"
                      value={opt.val}
                      checked={formData.consecuencia_critica === opt.val}
                      onChange={() => handleRadioChange('consecuencia_critica', opt.val)}
                      required
                    />
                    <label className="option-label" htmlFor={opt.id}>
                      <span className="option-bullet"></span>
                      <div className="option-content">
                        <span className="option-title">{opt.title}</span>
                        <span className="option-text">{opt.desc}</span>
                        {opt.val === 'Otro' && (
                          <div className={`other-field ${formData.consecuencia_critica === 'Otro' ? 'show' : ''}`}>
                            <input
                              id="consecuencia_critica_otro"
                              name="consecuencia_critica_otro"
                              type="text"
                              placeholder="Escribe aquí otra consecuencia crítica..."
                              value={formData.consecuencia_critica_otro}
                              onChange={handleChange}
                            />
                          </div>
                        )}
                      </div>
                    </label>
                  </div>
                ))}
              </div>
            </fieldset>
          </section>

          <section className="section">
            <div className="section-head">
              <h2 className="section-title">4. Nivel de digitalización actual</h2>
              <p className="section-desc">Marca qué tan manual es hoy la ejecución del proceso.</p>
            </div>

            <fieldset>
              <div className="scale-grid">
                {[
                  { id: 'nivel_5', val: '5', desc: 'Proceso fluido dentro del sistema actual' },
                  { id: 'nivel_4', val: '4', desc: 'Bajo nivel de manualidad' },
                  { id: 'nivel_3', val: '3', desc: 'Mixto entre sistema y trabajo manual' },
                  { id: 'nivel_2', val: '2', desc: 'Muy manual' },
                  { id: 'nivel_1', val: '1', desc: '100% manual, humano, papel o Excel' },
                ].map((opt) => (
                  <div className="option-card scale-card" key={opt.id}>
                    <input
                      className="option-input"
                      type="radio"
                      id={opt.id}
                      name="nivel_digitalizacion"
                      value={opt.val}
                      checked={formData.nivel_digitalizacion === opt.val}
                      onChange={() => handleRadioChange('nivel_digitalizacion', opt.val)}
                      required
                    />
                    <label className="option-label" htmlFor={opt.id}>
                      <div className="scale-number">{opt.val}</div>
                      <div className="scale-caption">{opt.desc}</div>
                    </label>
                  </div>
                ))}
              </div>
            </fieldset>
          </section>

          <section className="section">
            <div className="section-head">
              <h2 className="section-title">5. Nivel de madurez digital</h2>
              <p className="section-desc">
                Indica dónde reside principalmente la información para ejecutar el proceso. Si no aplica ninguna, marca “Otro” y escríbela.
              </p>
            </div>

            <fieldset>
              <div className="options">
                {[
                  { id: 'fuente_conocimiento', val: 'Conocimiento implícito', title: 'Conocimiento implícito', desc: 'La información está principalmente en la cabeza de las personas.' },
                  { id: 'fuente_archivos', val: 'Archivos locales', title: 'Archivos locales', desc: 'La información está en Excel, correos o archivos de cada colaborador.' },
                  { id: 'fuente_repositorios', val: 'Repositorios compartidos', title: 'Repositorios compartidos', desc: 'La información está en carpetas compartidas con estructura definida.' },
                  { id: 'fuente_software', val: 'Software formal', title: 'Software formal', desc: 'Está en sistemas formales, aunque hay que extraerla para usarla.' },
                  { id: 'fuente_otro_radio', val: 'Otro', title: 'Otro', desc: 'Escribe otra fuente principal de información.' },
                ].map((opt) => (
                  <div className="option-card" key={opt.id}>
                    <input
                      className="option-input"
                      type="radio"
                      id={opt.id}
                      name="fuente_informacion"
                      value={opt.val}
                      checked={formData.fuente_informacion === opt.val}
                      onChange={() => handleRadioChange('fuente_informacion', opt.val)}
                      required
                    />
                    <label className="option-label" htmlFor={opt.id}>
                      <span className="option-bullet"></span>
                      <div className="option-content">
                        <span className="option-title">{opt.title}</span>
                        <span className="option-text">{opt.desc}</span>
                        {opt.val === 'Otro' && (
                          <div className={`other-field ${formData.fuente_informacion === 'Otro' ? 'show' : ''}`}>
                            <input
                              id="fuente_informacion_otro"
                              name="fuente_informacion_otro"
                              type="text"
                              placeholder="Escribe aquí otra fuente de información..."
                              value={formData.fuente_informacion_otro}
                              onChange={handleChange}
                            />
                          </div>
                        )}
                      </div>
                    </label>
                  </div>
                ))}
              </div>
            </fieldset>
          </section>

          <section className="section">
            <div className="section-head">
              <h2 className="section-title">6. Beneficio esperado</h2>
              <p className="section-desc">
                Selecciona dónde vería Grupo KOI el mayor valor si este problema se resuelve con tecnología. Si no aplica ninguna, marca “Otro” y escríbela.
              </p>
            </div>

            <fieldset>
              <div className="options">
                {[
                  { id: 'beneficio_financiero', val: 'Reducción de pérdidas financieras', title: 'Reducción de pérdidas financieras', desc: 'Evitar sobrecostos, fugas o impactos económicos.' },
                  { id: 'beneficio_tiempo', val: 'Ahorro masivo de tiempo', title: 'Ahorro masivo de tiempo', desc: 'Reducir horas hombre en tareas repetitivas o manuales.' },
                  { id: 'beneficio_escalabilidad', val: 'Escalabilidad del negocio', title: 'Escalabilidad del negocio', desc: 'Poder operar más proyectos o activos con el mismo equipo.' },
                  { id: 'beneficio_errores', val: 'Reducción de errores técnicos', title: 'Reducción de errores técnicos', desc: 'Disminuir errores de interpretación, ejecución o facturación.' },
                  { id: 'beneficio_otro_radio', val: 'Otro', title: 'Otro', desc: 'Escribe otro beneficio esperado.' },
                ].map((opt) => (
                  <div className="option-card" key={opt.id}>
                    <input
                      className="option-input"
                      type="radio"
                      id={opt.id}
                      name="beneficio_esperado"
                      value={opt.val}
                      checked={formData.beneficio_esperado === opt.val}
                      onChange={() => handleRadioChange('beneficio_esperado', opt.val)}
                      required
                    />
                    <label className="option-label" htmlFor={opt.id}>
                      <span className="option-bullet"></span>
                      <div className="option-content">
                        <span className="option-title">{opt.title}</span>
                        <span className="option-text">{opt.desc}</span>
                        {opt.val === 'Otro' && (
                          <div className={`other-field ${formData.beneficio_esperado === 'Otro' ? 'show' : ''}`}>
                            <input
                              id="beneficio_esperado_otro"
                              name="beneficio_esperado_otro"
                              type="text"
                              placeholder="Escribe aquí otro beneficio esperado..."
                              value={formData.beneficio_esperado_otro}
                              onChange={handleChange}
                            />
                          </div>
                        )}
                      </div>
                    </label>
                  </div>
                ))}
              </div>
            </fieldset>
          </section>

          <section className="section">
            <div className="section-head">
              <h2 className="section-title">7. Comentarios adicionales</h2>
              <p className="section-desc">Campo libre opcional para ampliar la respuesta.</p>
            </div>

            <div className="field">
              <label className="label" htmlFor="comentarios_adicionales">Comentarios</label>
              <textarea
                id="comentarios_adicionales"
                name="comentarios_adicionales"
                placeholder="Agrega detalles, ejemplos o contexto adicional..."
                value={formData.comentarios_adicionales}
                onChange={handleChange}
              ></textarea>
            </div>
          </section>

          <div className="actions">
            <button type="submit" className="btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Enviando...' : 'Enviar formulario'}
            </button>
            <button type="button" className="btn-secondary" onClick={handleReset} disabled={isSubmitting}>
              Limpiar
            </button>
          </div>

          <div className={`status ${status.type} ${status.message ? 'show' : ''}`}>
            {status.message}
          </div>
        </form>
      </section>
    </main>
  );
};

export default FormPage;
