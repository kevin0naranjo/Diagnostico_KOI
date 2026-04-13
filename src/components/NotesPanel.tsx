import React, { useState, useEffect } from 'react';

interface Note {
  row_number?: string | number;
  Fecha: string;
  Notas: string;
  'Comentarios Adicionales': string;
}

interface NotesPanelProps {
  endpoint: string;
}

const NotesPanel: React.FC<NotesPanelProps> = ({ endpoint }) => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentNote, setCurrentNote] = useState<Note>({
    Fecha: new Intl.DateTimeFormat('es-CO', { dateStyle: 'short' }).format(new Date()),
    Notas: '',
    'Comentarios Adicionales': '',
  });
  const [status, setStatus] = useState<{ type: 'success' | 'error' | 'warning' | ''; message: string }>({
    type: '',
    message: '',
  });

  useEffect(() => {
    fetchNotes();
  }, []);

  const fetchNotes = async () => {
    setIsLoading(true);
    setStatus({ type: '', message: '' });
    try {
      const response = await fetch(endpoint);
      const data = await response.json();
      
      // Normalize data
      let normalized: Note[] = [];
      if (Array.isArray(data)) normalized = data;
      else if (data && Array.isArray(data.data)) normalized = data.data;
      else if (data && Array.isArray(data.items)) normalized = data.items;
      
      setNotes(normalized);
    } catch (error) {
      console.error('Error fetching notes:', error);
      setStatus({ type: 'error', message: 'No se pudieron cargar las notas.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setStatus({ type: 'warning', message: isEditing ? 'Actualizando nota...' : 'Guardando nota...' });
    
    try {
      const method = isEditing ? 'PUT' : 'POST';
      const response = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(currentNote),
      });

      if (!response.ok) throw new Error('Error en la petición');

      setStatus({ type: 'success', message: `Nota ${isEditing ? 'actualizada' : 'guardada'} correctamente.` });
      setCurrentNote({
        Fecha: new Intl.DateTimeFormat('es-CO', { dateStyle: 'short' }).format(new Date()),
        Notas: '',
        'Comentarios Adicionales': '',
      });
      setIsEditing(false);
      fetchNotes();
    } catch (error) {
      console.error('Error saving note:', error);
      setStatus({ type: 'error', message: 'No se pudo guardar la nota.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (row_number: string | number) => {
    if (!window.confirm('¿Estás seguro de que deseas eliminar esta nota?')) return;
    
    setIsLoading(true);
    setStatus({ type: 'warning', message: 'Eliminando nota...' });
    
    try {
      const response = await fetch(endpoint, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ row_number }),
      });

      if (!response.ok) throw new Error('Error al eliminar');

      setStatus({ type: 'success', message: 'Nota eliminada correctamente.' });
      fetchNotes();
    } catch (error) {
      console.error('Error deleting note:', error);
      setStatus({ type: 'error', message: 'No se pudo eliminar la nota.' });
    } finally {
      setIsLoading(false);
    }
  };

  const startEdit = (note: Note) => {
    setCurrentNote(note);
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setCurrentNote({
      Fecha: new Intl.DateTimeFormat('es-CO', { dateStyle: 'short' }).format(new Date()),
      Notas: '',
      'Comentarios Adicionales': '',
    });
    setIsEditing(false);
    setStatus({ type: '', message: '' });
  };

  return (
    <div className="notes-panel">
      <section className="section">
        <div className="section-head">
          <h3 className="section-title">{isEditing ? 'Editar Nota' : 'Agregar Nueva Nota'}</h3>
          <p className="section-desc">Registra información relevante para el seguimiento del proyecto.</p>
        </div>

        <form onSubmit={handleSave} className="grid-2">
          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label className="label">
              <span className="required-dot"></span> Notas Principales
            </label>
            <textarea
              placeholder="Escribe aquí los puntos más importantes..."
              value={currentNote.Notas}
              onChange={(e) => {
                setCurrentNote({ ...currentNote, Notas: e.target.value });
                e.target.style.height = 'auto';
                e.target.style.height = e.target.scrollHeight + 'px';
              }}
              required
              rows={1}
              style={{ overflow: 'hidden', minHeight: '80px' }}
            />
          </div>
          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label className="label">Comentarios</label>
            <textarea
              placeholder="Detalles adicionales, observaciones o contexto extra..."
              value={currentNote['Comentarios Adicionales']}
              onChange={(e) => {
                setCurrentNote({ ...currentNote, 'Comentarios Adicionales': e.target.value });
                e.target.style.height = 'auto';
                e.target.style.height = e.target.scrollHeight + 'px';
              }}
              rows={1}
              style={{ overflow: 'hidden', minHeight: '60px' }}
            />
          </div>

          <div className="actions" style={{ gridColumn: 'span 2' }}>
            <button type="submit" className="btn-primary" disabled={isLoading}>
              {isEditing ? 'Actualizar Nota' : 'Guardar Nota'}
            </button>
            {isEditing && (
              <button type="button" className="btn-ghost" onClick={cancelEdit}>
                Cancelar
              </button>
            )}
          </div>
        </form>
      </section>

      <div className={`status ${status.type} ${status.message ? 'show' : ''}`} style={{ marginBottom: '20px' }}>
        {status.message}
      </div>

      <div className="notes-list-header">
        <h3>Historial de Notas</h3>
        <span className="meta-pill">Total: {notes.length}</span>
      </div>

      <div className="notes-grid">
        {notes.length > 0 ? (
          notes.map((note, idx) => (
            <div className="note-card" key={idx}>
              <div className="note-card-head">
                <span className="note-date">{note.Fecha}</span>
                <div className="note-actions">
                  <button className="note-action-btn edit" onClick={() => startEdit(note)} title="Editar">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 113 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
                  </button>
                  <button className="note-action-btn delete" onClick={() => note.row_number && handleDelete(note.row_number)} title="Eliminar">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" /></svg>
                  </button>
                </div>
              </div>
              <div className="note-content">
                <p className="note-text">{note.Notas}</p>
                {note['Comentarios Adicionales'] && (
                  <div className="note-extra">
                    <strong>Comentarios:</strong>
                    <p>{note['Comentarios Adicionales']}</p>
                  </div>
                )}
              </div>
            </div>
          ))
        ) : (
          !isLoading && (
            <div className="empty-state">
              <h3>No hay notas registradas</h3>
              <p>Comienza agregando tu primera nota en el formulario de arriba.</p>
            </div>
          )
        )}
      </div>

      {isLoading && <div className="loading-spinner">Actualizando...</div>}
    </div>
  );
};

export default NotesPanel;
