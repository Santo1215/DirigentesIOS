import AsyncStorage from '@react-native-async-storage/async-storage';

export const API_URL = 'https://dirigentes.onrender.com';

let onUnauthorizedCallback = null;

/**
 * Permite suscribir un callback global cuando el backend responda 401 (Sesión expirada).
 * Por ejemplo para redirigir al login o limpiar sesión.
 */
export const setOnUnauthorizedCallback = (callback) => {
  onUnauthorizedCallback = callback;
};

/**
 * Cliente HTTP unificado con inyección automática de token y manejo de errores.
 */
export const request = async (endpoint, options = {}) => {
  try {
    const token = options.token || (await AsyncStorage.getItem('token'));
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    };

    const res = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (res.status === 401 && onUnauthorizedCallback) {
      onUnauthorizedCallback();
    }

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const errorMsg = data.error || data.message || `Error en la petición (${res.status})`;
      const error = new Error(errorMsg);
      error.status = res.status;
      error.data = data;
      throw error;
    }

    return data;
  } catch (error) {
    console.error(`❌ Error fetch [${options.method || 'GET'} ${endpoint}]:`, error.message);
    throw error;
  }
};

// ====== MÓDULO AUTH ======
export const testBackend = () => request('/');
export const login = (usuario, contrasena) =>
  request('/login', { method: 'POST', body: JSON.stringify({ usuario, contrasena }) });
export const registrarBiometriaMovil = (deviceName, token) =>
  request('/auth/biometric/register', { method: 'POST', token, body: JSON.stringify({ deviceName }) });
export const loginBiometriaMovil = (biometricToken) =>
  request('/auth/biometric/login', { method: 'POST', body: JSON.stringify({ biometricToken }) });
export const revocarBiometriaMovil = (biometricToken) =>
  request('/auth/biometric/revoke', { method: 'POST', body: JSON.stringify({ biometricToken }) });
export const getEstadoWebAuthn = () => request('/auth/webauthn/status');
export const eliminarCredencialesWebAuthn = () => request('/auth/webauthn/credentials', { method: 'DELETE' });

// ====== MÓDULO DIRIGENTES ======
export const getDirigentes = () => request('/dirigentes');
export const getDirigenteQR = (id) => request(`/dirigente/${id}/qr`);
export const crearDirigente = (datos) => request('/dirigente', { method: 'POST', body: JSON.stringify(datos) });
export const actualizarDirigente = (id, datos) => request(`/dirigente/${id}`, { method: 'PUT', body: JSON.stringify(datos) });
export const eliminarDirigente = (id) => request(`/dirigente/${id}`, { method: 'DELETE' });
export const actualizarContrasena = (id, contrasenaActual, contrasenaNueva) =>
  request(`/dirigente/${id}/contrasena`, { method: 'PUT', body: JSON.stringify({ contrasenaActual, contrasenaNueva }) });

// ====== MÓDULO TRIBUS ======
export const getTribus = () => request('/tribus');
export const crearTribu = (datos) => request('/tribu', { method: 'POST', body: JSON.stringify(datos) });
export const actualizarTribu = (id, datos) => request(`/tribu/${id}`, { method: 'PUT', body: JSON.stringify(datos) });
export const eliminarTribu = (id) => request(`/tribu/${id}`, { method: 'DELETE' });
export const actualizarPuntosTribu = (idTribu, puntos) =>
  request('/tribu/puntos', { method: 'POST', body: JSON.stringify({ id_tribu: idTribu, puntos }) });

// ====== MÓDULO COMITÉS ======
export const getComites = () => request('/comites');
export const getComitesGestion = () => request('/comites/gestion');
export const getMisPermisosComite = () => request('/comites/mis-permisos');
export const actualizarPermisosComite = (nombre, puede_crear_actividades, puede_poner_multas) =>
  request('/comite/permisos', { method: 'PUT', body: JSON.stringify({ nombre, puede_crear_actividades, puede_poner_multas }) });
export const crearComite = (datos) => request('/comite', { method: 'POST', body: JSON.stringify(datos) });
export const eliminarComite = (nombre) => request('/comite', { method: 'DELETE', body: JSON.stringify({ nombre }) });

// ====== MÓDULO ASISTENCIA DIRIGENTES ======
export const registrarAsistenciaQR = (codigo_qr) =>
  request('/asistencia/qr', { method: 'POST', body: JSON.stringify({ codigo_qr }) });
export const registrarAsistenciaManual = (asistenciaData) => {
  const payload = typeof asistenciaData === 'string' ? { codigo: asistenciaData } : asistenciaData;
  return request('/asistencia/manual', { method: 'POST', body: JSON.stringify(payload) });
};
export const getAsistenciaFecha = (fecha) => request(`/asistencia/fecha/${fecha}`);
export const actualizarAsistencia = (datos) => request('/asistencia', { method: 'PUT', body: JSON.stringify(datos) });
export const buscarAsistenciaDirigente = (id, desde, hasta) => {
  const query = desde && hasta ? `?desde=${desde}&hasta=${hasta}` : '';
  return request(`/asistencia/dirigente/${id}/buscar${query}`);
};
export const getReporteTribus = (desde, hasta) => request(`/asistencia/reporte-tribus?desde=${desde}&hasta=${hasta}`);
export const getAsistenciaTribu = (idTribu, desde, hasta) => request(`/asistencia/tribu/${idTribu}?desde=${desde}&hasta=${hasta}`);
export const getAsistenciaTribusTodas = (desde, hasta) => request(`/asistencia/tribus/todas?desde=${desde}&hasta=${hasta}`);
export const eliminarAsistenciaDirigentes = () => request('/asistencia/dirigentes', { method: 'DELETE' });

// ====== MÓDULO MULTAS ======
export const getMultas = () => request('/multas');
export const getMultasDirigente = (id) => request(`/multas/dirigente/${id}`);
export const crearMulta = (datos) => request('/multas', { method: 'POST', body: JSON.stringify(datos) });
export const eliminarMulta = (id) => request(`/multa/${id}`, { method: 'DELETE' });

// ====== MÓDULO EXODITOS ======
export const getExoditos = () => request('/exoditos');
export const getExoditosTribu = (idTribu) => request(`/exoditos/tribu/${idTribu}`);
export const getExoditosSinai = () => request('/exoditos/sinai');
export const crearExodito = (datos) => request('/exoditos', { method: 'POST', body: JSON.stringify(datos) });
export const actualizarExodito = (id, datos) => request(`/exodito/${id}`, { method: 'PUT', body: JSON.stringify(datos) });
export const eliminarExodito = (id) => request(`/exodito/${id}`, { method: 'DELETE' });

// ====== MÓDULO ASISTENCIA EXODITOS ======
export const getAsistenciaExoditos = () => request('/asistencia/exoditos');
export const getAsistenciaExoditosFecha = (fecha) => request(`/asistencia/exoditos/${fecha}`);
export const registrarAsistenciaExoditos = (asistencias, fecha) =>
  request('/asistencia/exoditos', { method: 'POST', body: JSON.stringify({ asistencias, fecha }) });
export const getAsistenciaSinaiFecha = (fecha) => request(`/asistencia/exoditos/sinai/${fecha}`);
export const registrarAsistenciaSinai = (asistencias, fecha) =>
  request('/asistencia/exoditos/sinai', { method: 'POST', body: JSON.stringify({ asistencias, fecha }) });
export const buscarAsistenciaExodito = (id, desde, hasta) => {
  const query = desde && hasta ? `?desde=${desde}&hasta=${hasta}` : '';
  return request(`/asistencia/exodito/${id}/buscar${query}`);
};
export const getTodosExoditosAsistencia = (desde, hasta) => request(`/asistencia/exoditos/todos?desde=${desde}&hasta=${hasta}`);

// ====== MÓDULO ACTIVIDADES ======
export const getActividades = () => request('/actividades');
export const crearActividad = (datos) => request('/actividades', { method: 'POST', body: JSON.stringify(datos) });
export const actualizarActividad = (id, datos) => request(`/actividades/${id}`, { method: 'PUT', body: JSON.stringify(datos) });
export const eliminarActividad = (id) => request(`/actividades/${id}`, { method: 'DELETE' });
export const confirmarAsistenciaActividad = (id, id_dirigente, estado) =>
  request(`/actividades/${id}/confirmar`, { method: 'POST', body: JSON.stringify({ id_dirigente, estado }) });
export const getAsistentesActividad = (id) => request(`/actividades/${id}/asistentes`);

// ====== MÓDULO MATERIALES ======
export const getMateriales = () => request('/materiales');
export const getMaterialesTodos = () => request('/materiales/todos');
export const crearMaterial = (datos) => request('/materiales', { method: 'POST', body: JSON.stringify(datos) });
export const actualizarMaterial = (id, datos) => request(`/materiales/${id}`, { method: 'PUT', body: JSON.stringify(datos) });
export const eliminarMaterial = (id) => request(`/materiales/${id}`, { method: 'DELETE' });

// ====== MÓDULO ASAMBLEAS ======
export const getAsambleas = () => request('/asambleas');
export const crearAsamblea = (datos) => request('/asambleas', { method: 'POST', body: JSON.stringify(datos) });
export const actualizarAsamblea = (id, datos) => request(`/asambleas/${id}`, { method: 'PUT', body: JSON.stringify(datos) });
export const eliminarAsamblea = (id) => request(`/asambleas/${id}`, { method: 'DELETE' });
export const getCalificacionesAsamblea = (id) => request(`/asambleas/${id}/calificaciones`);
export const getMiCalificacionAsamblea = (id, idDirigente) => request(`/asambleas/${id}/mi-calificacion?id_dirigente=${idDirigente}`);
export const calificarAsamblea = (id, datos) =>
  request(`/asambleas/${id}/calificaciones`, { method: 'POST', body: JSON.stringify(datos) });

// ====== MÓDULO NOTIFICACIONES ======
export const registrarPushToken = (token) => request('/push-token', { method: 'POST', body: JSON.stringify({ token }) });
export const registrarPushTokenWeb = (subscription) =>
  request('/push-token/web', { method: 'POST', body: JSON.stringify({ subscription }) });
export const enviarRecordatorioTribu = () => request('/notificacion/recordatorio-tribu', { method: 'POST' });

// ====== MÓDULO SUGERENCIAS PUNTOS ======
export const getSugerenciasUsuario = (idDirigente) => request(`/sugerencias-puntos/usuario/${idDirigente}`);
export const crearSugerenciaPuntos = (datos) => request('/sugerencias-puntos', { method: 'POST', body: JSON.stringify(datos) });
export const getSugerenciasPendientes = (idVotante) => request(`/sugerencias-puntos/pendientes?id_votante=${idVotante || 0}`);
export const votarSugerenciaPuntos = (id, datos) =>
  request(`/sugerencias-puntos/${id}/votar`, { method: 'POST', body: JSON.stringify(datos) });

// ====== MÓDULO ADMIN ======
export const limpiarDatosOperativos = () => request('/admin/limpiar-datos', { method: 'DELETE' });

export default {
  request,
  setOnUnauthorizedCallback,
  login,
  getDirigentes,
  getTribus,
  getComites,
  getActividades,
  getMateriales,
  getAsambleas,
  getMultas,
  getExoditos,
};
