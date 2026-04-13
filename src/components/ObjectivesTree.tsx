import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';

interface TreeData {
  row_number: number;
  'Problema Central': string;
  'Causas Directas': string;
  'Causas Indirectas': string;
  'Efectos Directos': string;
  'Efectos Indirectos': string;
  'Fin último problemas': string;
  'Objetivo Central': string;
  'Medios Directos': string;
  'Medios Indirectos': string;
  'Resultados Directos': string;
  'Impactos Indirectos': string;
  'Fin último Objetivos': string;
}

interface ObjectivesTreeProps {
  endpoint: string;
}

// Internal Component for Auto-resizing Textarea
const AutoTextarea: React.FC<{
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  rows?: number;
}> = ({ value, onChange, placeholder, className, rows = 1 }) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const adjustHeight = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      // Use scrollHeight but prevent it from jumping too much
      const nextHeight = textarea.scrollHeight;
      textarea.style.height = `${nextHeight}px`;
    }
  };

  useLayoutEffect(() => {
    adjustHeight();
  }, [value]);

  // Adjust on window resize as well
  useEffect(() => {
    window.addEventListener('resize', adjustHeight);
    return () => window.removeEventListener('resize', adjustHeight);
  }, []);

  return (
    <textarea
      ref={textareaRef}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onInput={adjustHeight}
      placeholder={placeholder}
      className={`auto-textarea ${className || ''}`}
      rows={rows}
    />
  );
};

// Internal Component for List Editing (Vertical List of Editable Textareas)
const ListEditor: React.FC<{
  value: string;
  onChange: (value: string) => void;
  label: string;
  colorClass?: string;
}> = ({ value, onChange, label, colorClass }) => {
  // Parse items, handling empty strings and removing extra spaces
  const items = value.split(',').map(s => s.trim()).filter(Boolean);
  const [newItem, setNewItem] = useState('');

  const updateItem = (index: number, newValue: string) => {
    const newItems = [...items];
    newItems[index] = newValue;
    onChange(newItems.join(', '));
  };

  const addItem = () => {
    if (!newItem.trim()) return;
    const updated = [...items, newItem.trim()].join(', ');
    onChange(updated);
    setNewItem('');
  };

  const removeItem = (index: number) => {
    const updated = items.filter((_, i) => i !== index).join(', ');
    onChange(updated);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addItem();
    }
  };

  return (
    <div className="list-editor-v2">
      <label className="label">{label}</label>
      <div className="list-container">
        {items.map((item, idx) => (
          <div key={idx} className={`list-item-row ${colorClass || ''}`}>
            <AutoTextarea
              value={item}
              onChange={(val) => updateItem(idx, val)}
              className="list-item-input"
            />
            <button type="button" className="btn-remove-item" onClick={() => removeItem(idx)} title="Eliminar">
              &times;
            </button>
          </div>
        ))}
        {items.length === 0 && (
          <div className="muted" style={{ fontSize: '12px', padding: '8px 0' }}>
            No hay elementos. Añade uno abajo.
          </div>
        )}
      </div>
      <div className="list-add-box v2">
        <input
          type="text"
          placeholder="Añadir nuevo elemento..."
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button type="button" onClick={addItem} className="btn-add-item">+</button>
      </div>
    </div>
  );
};

const ObjectivesTree: React.FC<ObjectivesTreeProps> = ({ endpoint }) => {
  const [data, setData] = useState<TreeData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error' | 'warning' | ''; message: string }>({
    type: '',
    message: '',
  });

  useEffect(() => {
    fetchTree();
  }, []);

  const fetchTree = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(endpoint);
      const json = await response.json();
      const items = Array.isArray(json) ? json : (json.data || json.items || []);
      if (items.length > 0) {
        setData(items[0]);
      }
    } catch (error) {
      console.error('Error fetching tree:', error);
      setStatus({ type: 'error', message: 'No se pudo cargar el árbol.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    setIsLoading(true);
    setStatus({ type: 'warning', message: 'Sincronizando cambios con el servidor...' });
    try {
      const response = await fetch(endpoint, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Error en la actualización');
      setStatus({ type: 'success', message: 'Estructura guardada correctamente.' });
    } catch (error) {
      console.error('Error updating tree:', error);
      setStatus({ type: 'error', message: 'Error al sincronizar los cambios.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegenerate = async () => {
    if (!window.confirm('¿Deseas regenerar la estructura con IA? Esto sobrescribirá los cambios no guardados.')) return;
    setIsLoading(true);
    setStatus({ type: 'warning', message: 'Regenerando estructura estratégica...' });
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) throw new Error('Error en la regeneración');
      
      setStatus({ type: 'success', message: 'Regeneración completada exitosamente.' });
      setTimeout(fetchTree, 3000);
    } catch (error) {
      console.error('Error regenerating tree:', error);
      setStatus({ type: 'error', message: 'No se pudo completar la regeneración.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (field: keyof TreeData, value: string) => {
    if (!data) return;
    setData({ ...data, [field]: value });
  };

  if (isLoading && !data) {
    return (
      <div className="loading-spinner">
        <div className="spinner"></div>
        <p>Cargando estructura estratégica...</p>
      </div>
    );
  }

  return (
    <div className="objectives-tree-panel">
      <div className="toolbar" style={{ marginBottom: '24px' }}>
        <div className="toolbar-left">
          <h3>Estructura Estratégica · Árbol de Objetivos</h3>
          <p className="muted">Define y ajusta la lógica causal de tu proyecto.</p>
        </div>
        <div className="actions">
          <button type="button" className="btn-secondary" onClick={fetchTree} disabled={isLoading}>
            Recargar
          </button>
          <button type="button" className="btn-primary" onClick={handleRegenerate} disabled={isLoading}>
            Regenerar con IA
          </button>
        </div>
      </div>

      <div className={`status ${status.type} ${status.message ? 'show' : ''}`} style={{ marginBottom: '20px' }}>
        {status.message}
      </div>

      {data ? (
        <form onSubmit={handleUpdate}>
          <div className="tree-grid">
            {/* Árbol de Problemas */}
            <div className="tree-section problem-tree">
              <div className="section-header">
                <span className="id-badge-red">Situación Actual</span>
                <h4>Árbol de Problemas</h4>
              </div>

              <div className="tree-group">
                <div className="field">
                  <label className="label">Problema Central</label>
                  <AutoTextarea
                    value={data['Problema Central']}
                    onChange={(val) => handleChange('Problema Central', val)}
                    placeholder="Problema principal detectado..."
                  />
                </div>
                
                <ListEditor
                  label="Causas Directas"
                  value={data['Causas Directas']}
                  onChange={(val) => handleChange('Causas Directas', val)}
                  colorClass="border-red"
                />

                <ListEditor
                  label="Causas Indirectas"
                  value={data['Causas Indirectas']}
                  onChange={(val) => handleChange('Causas Indirectas', val)}
                  colorClass="border-red-soft"
                />

                <div className="grid-2">
                  <ListEditor
                    label="Efectos Directos"
                    value={data['Efectos Directos']}
                    onChange={(val) => handleChange('Efectos Directos', val)}
                    colorClass="border-orange"
                  />
                  <ListEditor
                    label="Efectos Indirectos"
                    value={data['Efectos Indirectos']}
                    onChange={(val) => handleChange('Efectos Indirectos', val)}
                    colorClass="border-orange-soft"
                  />
                </div>

                <div className="field">
                  <label className="label">Fin Último (Negativo)</label>
                  <AutoTextarea
                    value={data['Fin último problemas']}
                    onChange={(val) => handleChange('Fin último problemas', val)}
                    placeholder="Consecuencia final de no intervenir..."
                  />
                </div>
              </div>
            </div>

            {/* Árbol de Objetivos */}
            <div className="tree-section objective-tree">
              <div className="section-header">
                <span className="id-badge-green">Situación Esperada</span>
                <h4>Árbol de Objetivos</h4>
              </div>

              <div className="tree-group">
                <div className="field">
                  <label className="label">Objetivo Central</label>
                  <AutoTextarea
                    value={data['Objetivo Central']}
                    onChange={(val) => handleChange('Objetivo Central', val)}
                    placeholder="Propósito principal del proyecto..."
                  />
                </div>

                <ListEditor
                  label="Medios Directos"
                  value={data['Medios Directos']}
                  onChange={(val) => handleChange('Medios Directos', val)}
                  colorClass="border-green"
                />

                <ListEditor
                  label="Medios Indirectos"
                  value={data['Medios Indirectos']}
                  onChange={(val) => handleChange('Medios Indirectos', val)}
                  colorClass="border-green-soft"
                />

                <div className="grid-2">
                  <ListEditor
                    label="Resultados Directos"
                    value={data['Resultados Directos']}
                    onChange={(val) => handleChange('Resultados Directos', val)}
                    colorClass="border-teal"
                  />
                  <ListEditor
                    label="Impactos Indirectos"
                    value={data['Impactos Indirectos']}
                    onChange={(val) => handleChange('Impactos Indirectos', val)}
                    colorClass="border-teal-soft"
                  />
                </div>

                <div className="field">
                  <label className="label">Fin Último (Positivo)</label>
                  <AutoTextarea
                    value={data['Fin último Objetivos']}
                    onChange={(val) => handleChange('Fin último Objetivos', val)}
                    placeholder="Impacto positivo a largo plazo..."
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="form-footer" style={{ marginTop: '40px', textAlign: 'center' }}>
            <button type="submit" className="btn-primary" disabled={isLoading} style={{ padding: '18px 80px', fontSize: '16px' }}>
              {isLoading ? 'Guardando...' : 'Sincronizar Estructura Completa'}
            </button>
          </div>
        </form>
      ) : (
        <div className="empty-state">
          <div className="empty-icon">🌳</div>
          <h3>Sin Estructura Detectada</h3>
          <p>La base de datos está vacía. Genera una estructura con IA para comenzar.</p>
        </div>
      )}
    </div>
  );
};

export default ObjectivesTree;
