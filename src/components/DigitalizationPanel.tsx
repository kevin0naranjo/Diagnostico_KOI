import React, { useState, useEffect, useMemo } from 'react';
import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from 'recharts';

interface DigitalizationData {
  row_number?: number;
  Gobernanza?: number;
  'Activos y Datos'?: number;
  'Digitalizacion de Procesos'?: number;
  'Monitoreo y Analitica'?: number;
  'Agilidad y Mejora'?: number;
}

interface Props {
  endpoint: string;
}

const DigitalizationPanel: React.FC<Props> = ({ endpoint }) => {
  const [data, setData] = useState<DigitalizationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const resp = await fetch(endpoint);
      if (!resp.ok) throw new Error('Error al cargar datos de digitalización');
      const json = await resp.json();
      
      // Handle array or object
      const payload = Array.isArray(json) ? json[0] : json;
      
      if (payload) {
        setData(payload);
      } else {
        setError('No se encontraron datos de digitalización.');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error desconocido');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [endpoint]);

  const dims = useMemo(() => {
    if (!data) return [];
    return [
      { label: "Gobernanza", value: Number(data.Gobernanza) || 0 },
      { label: "Activos y Datos", value: Number(data['Activos y Datos']) || 0 },
      { label: "Digitalización de Procesos", value: Number(data['Digitalizacion de Procesos']) || 0 },
      { label: "Monitoreo y Analítica", value: Number(data['Monitoreo y Analitica']) || 0 },
      { label: "Agilidad y Mejora", value: Number(data['Agilidad y Mejora']) || 0 },
    ];
  }, [data]);

  const score = useMemo(() => {
    if (dims.length === 0) return 0;
    const total = dims.reduce((acc, curr) => acc + curr.value, 0);
    const maxPossible = dims.length * 4;
    return (total / maxPossible) * 100;
  }, [dims]);

  const scoreLabel = score < 50 ? "Baja Digitalización" : score < 75 ? "Media Digitalización" : "Alta Digitalización";

  if (loading) return <div className="empty-state"><h3>Cargando diagnóstico...</h3></div>;
  if (error) return <div className="empty-state"><h3>Error</h3><p>{error}</p></div>;
  if (!data) return <div className="empty-state"><h3>No hay datos disponibles</h3></div>;

  return (
    <div className="digitalization-content" style={{ animation: 'fadeIn 0.6s ease' }}>
      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '20px', marginBottom: '30px' }}>
        <div>
           <h1 style={{ margin: 0, fontSize: '2.5rem', fontWeight: 900, letterSpacing: '-0.05em', color: 'var(--primary)' }}>Digitalización</h1>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary)', letterSpacing: '-0.02em' }}>
            Score: {score.toFixed(2)}% – {scoreLabel}
          </div>
          <p style={{ marginTop: '8px', fontSize: '14px', color: 'var(--muted)', maxWidth: '400px', lineHeight: 1.4 }}>
            Diagnóstico basado en el NIST Cybersecurity Framework (CSF) 2.0{' '}
            <a
              href="https://doi.org/10.6028/NIST.CSWP.29"
              target="_blank"
              rel="noreferrer"
              style={{ color: 'var(--primary)', textDecoration: 'underline' }}
            >
              NIST CSF 2.0
            </a>
          </p>
        </div>
      </div>

      {/* BODY */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '30px' }}>
        {/* LEFT: CHART + SCALE */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 'var(--radius-xl)', padding: '20px', boxShadow: 'var(--shadow-soft)' }}>
            <div style={{ height: '350px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={dims} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis dataKey="label" tick={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }} />
                  <PolarRadiusAxis domain={[0, 4]} tickCount={5} axisLine={false} tick={{ fontSize: 10 }} />
                  <Radar
                    dataKey="value"
                    stroke="var(--primary)"
                    fill="var(--primary)"
                    fillOpacity={0.15}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={{ background: 'var(--primary-soft)', padding: '20px', borderRadius: 'var(--radius-lg)', color: 'var(--primary)', fontSize: '14px', lineHeight: 1.5 }}>
            <p style={{ marginBottom: '8px' }}>1: <b style={{ fontWeight: 800 }}>Parcial / Adhoc</b> – Manual, Reactivo, Fragmentado</p>
            <p style={{ marginBottom: '8px' }}>2: <b style={{ fontWeight: 800 }}>Riesgos Informados</b> – Uso Inconsistente, Básico</p>
            <p style={{ marginBottom: '8px' }}>3: <b style={{ fontWeight: 800 }}>Repetible</b> – Estandarizado, Procesos Integrados</p>
            <p style={{ marginBottom: 0 }}>4: <b style={{ fontWeight: 800 }}>Adaptativo</b> – Automatizado, Optimizado, <i style={{ fontStyle: 'italic' }}>Data Driven</i></p>
          </div>
        </div>

        {/* RIGHT: QUESTIONS */}
        <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 'var(--radius-xl)', padding: '30px', boxShadow: 'var(--shadow-soft)' }}>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {[
              { title: "Gobernanza", desc: "¿Está la gobernanza digital definida formalmente y alineada con la estrategia?" },
              { title: "Activos y Datos", desc: "¿Son los activos digitales y datos inventariados y administrados?" },
              { title: "Digitalización de Procesos", desc: "¿Son los procesos principales soportados digitalmente y estandarizados?" },
              { title: "Monitoreo y Analítica", desc: "¿Existe monitoreo digital y analítica de datos?" },
              { title: "Agilidad y Mejora", desc: "¿La organización mejora continuamente utilizando datos?" },
            ].map((item, idx) => (
              <li key={idx} style={{ display: 'flex', gap: '15px', alignItems: 'flex-start' }}>
                <span style={{ color: 'var(--primary)', fontWeight: 900, fontSize: '1.2rem' }}>•</span>
                <span style={{ fontSize: '16px', color: 'var(--text)', lineHeight: 1.4 }}>
                  <b style={{ fontWeight: 800, color: 'var(--primary)' }}>{item.title}</b> – {item.desc}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default DigitalizationPanel;
