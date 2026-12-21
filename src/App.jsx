// src/App.jsx
import React, { useState, useEffect } from 'react';
import { db } from './firebase/config';
import { collection, getDocs } from 'firebase/firestore';
import Regalo from './components/Regalo';
import './App.css';

function App() {
  const [datosCliente, setDatosCliente] = useState(null);
  const [estadoRuta, setEstadoRuta] = useState('cargando'); // 'cargando' | 'no-encontrado' | 'inactivo' | 'ok'
  const [claveIngresada, setClaveIngresada] = useState('');
  const [bloqueado, setBloqueado] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDatos = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'clientes'));
        const path = window.location.pathname
          .replace(/^\/+|\/+$/g, '')
          .toLowerCase()
          .trim();

        let clienteEncontrado = null;

        if (path) {
          querySnapshot.forEach((docSnap) => {
            const idDoc = docSnap.id.toLowerCase().trim();
            if (idDoc === path) {
              clienteEncontrado = docSnap.data();
            }
          });
        }

        if (!clienteEncontrado) {
          setEstadoRuta('no-encontrado');
          return;
        }

        setDatosCliente(clienteEncontrado);

        const estaInactivo =
          clienteEncontrado.activo === false ||
          String(clienteEncontrado.activo).toLowerCase() === 'false';

        if (estaInactivo) {
          setEstadoRuta('inactivo');
          return;
        }

        setEstadoRuta('ok');
      } catch (err) {
        console.error('Error al cargar Firebase:', err);
        setEstadoRuta('no-encontrado');
      }
    };

    fetchDatos();
  }, []);

  // Control para permitir solo números, un guion y máximo 5 caracteres
  const manejarCambioInput = (e) => {
    let valor = e.target.value;

    // Permitir solo números y el símbolo guion (-)
    valor = valor.replace(/[^0-9-]/g, '');

    // Limitar estrictamente a 5 caracteres (ej: DD-MM)
    if (valor.length <= 5) {
      setClaveIngresada(valor);
    }
  };

  const verificarClave = (e) => {
    e.preventDefault();
    if (!datosCliente) return;

    const fechaReal = String(
      datosCliente.fechaSecreta ||
        datosCliente.fecha ||
        datosCliente.clave ||
        datosCliente.password ||
        ''
    ).trim();

    const claveEscrita = String(claveIngresada).trim();

    if (claveEscrita === fechaReal) {
      setBloqueado(false);
      setError('');
    } else {
      setError('❌ Fecha incorrecta, prueba otra vez mi amor.');
    }
  };

  if (estadoRuta === 'cargando') {
    return (
      <div className="app-container">
        <p style={{ color: '#0369a1', fontWeight: 600 }}>
          Cargando sorpresa romántica... 💖
        </p>
      </div>
    );
  }

  if (estadoRuta === 'no-encontrado' || !datosCliente) {
    return (
      <div className="app-container">
        <div className="pantalla-bloqueo">
          <p style={{ color: '#b45309', fontWeight: 600 }}>
            No se encontró el regalo para este enlace. 😢
          </p>
        </div>
      </div>
    );
  }

  if (estadoRuta === 'inactivo') {
    return (
      <div className="app-container">
        <div className="pantalla-bloqueo">
          <p style={{ color: '#451a03', fontWeight: 600 }}>
            Este enlace de regalo ya finalizó. 🔒
          </p>
        </div>
      </div>
    );
  }

  const limpiarTextoFirebase = (texto, porDefecto) => {
    if (!texto) return porDefecto;
    let limpio = String(texto).trim();
    limpio = limpio.replace(/^["']+|["']+$/g, '').trim();
    return limpio || porDefecto;
  };

  const nombrePareja =
    datosCliente.nombrePareja || datosCliente.nombreCliente || 'ti';
  const tituloPorDefecto = `Un regalo especial para ${nombrePareja} 🎁`;
  const mensajePorDefecto =
    'Para descubrir tu sorpresa, ingresa la fecha especial (Día-Mes):';

  const tituloBloqueo = limpiarTextoFirebase(
    datosCliente.tituloBloqueo || datosCliente.titulo,
    tituloPorDefecto
  );
  const mensajeBloqueo = limpiarTextoFirebase(
    datosCliente.mensajeBloqueo || datosCliente.mensaje,
    mensajePorDefecto
  );
  const claseTema = datosCliente.tema ? `tema-${datosCliente.tema}` : '';

  return (
    <div className={`app-container ${claseTema}`.trim()}>
      {bloqueado ? (
        <div className="pantalla-bloqueo">
          <h2
            style={{
              fontFamily: 'Playfair Display, serif',
              color: '#451a03',
              fontSize: '1.4rem',
              marginBottom: '10px',
            }}
          >
            {tituloBloqueo}
          </h2>
          <p style={{ color: '#78716c', fontSize: '0.95rem', margin: '15px 0' }}>
            {mensajeBloqueo}
          </p>
          <form onSubmit={verificarClave}>
            <input
              type="text"
              placeholder="Ej: 03-04"
              maxLength="5"
              value={claveIngresada}
              onChange={manejarCambioInput}
            />
            <br />
            <button type="submit">Desbloquear 🔓</button>
          </form>
          {error && <p className="error">{error}</p>}
        </div>
      ) : (
        <Regalo
          datos={datosCliente}
          onCerrarSesion={() => {
            setBloqueado(true);
            setClaveIngresada('');
          }}
        />
      )}
    </div>
  );
}

export default App;
