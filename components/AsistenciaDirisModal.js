import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Circle } from 'react-native-svg';
import { API_URL } from '../api';

let DateTimePicker = null;
if (Platform.OS !== 'web') {
  DateTimePicker = require('@react-native-community/datetimepicker').default;
}

function hoy() {
  return new Date().toISOString().slice(0, 10);
}

function hace30Dias() {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().slice(0, 10);
}

function formatDate(iso) {
  if (!iso) return '';
  const datePart = String(iso).split('T')[0].split(' ')[0];
  const [y, m, d] = datePart.split('-');
  return `${d}/${m}/${y}`;
}

function DateField({ label, value, onChange }) {
  const isWeb = Platform.OS === 'web';
  const [mostrarPicker, setMostrarPicker] = useState(false);

  const parseFecha = (fechaStr) => {
    const [y, m, d] = fechaStr.split('-').map(Number);
    return new Date(y, m - 1, d);
  };

  const handleNativeChange = (event, selectedDate) => {
    setMostrarPicker(false);
    if (selectedDate) {
      const y = selectedDate.getFullYear();
      const m = String(selectedDate.getMonth() + 1).padStart(2, '0');
      const d = String(selectedDate.getDate()).padStart(2, '0');
      onChange(`${y}-${m}-${d}`);
    }
  };

  return (
    <View style={styles.dateField}>
      <Text style={styles.dateLabel}>{label}</Text>
      {isWeb ? (
        <input
          type="date"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{
            border: '1.5px solid #E2E8F0',
            borderRadius: 12,
            padding: '10px 14px',
            fontSize: 14,
            color: '#1E293B',
            outline: 'none',
            fontFamily: 'inherit',
            width: '100%',
            boxSizing: 'border-box',
            backgroundColor: '#F8FAFC',
          }}
        />
      ) : (
        <>
          <TouchableOpacity
            style={styles.nativeDateInput}
            onPress={() => setMostrarPicker(true)}
            activeOpacity={0.8}
          >
            <Ionicons
              name="calendar-outline"
              size={16}
              color="#64748B"
              style={{ marginRight: 8 }}
            />
            <Text style={{ color: '#334155', fontSize: 14, fontWeight: '500' }}>
              {value}
            </Text>
          </TouchableOpacity>

          {mostrarPicker && DateTimePicker && (
            <DateTimePicker
              value={parseFecha(value)}
              mode="date"
              maximumDate={new Date()}
              onChange={handleNativeChange}
            />
          )}
        </>
      )}
    </View>
  );
}

function BarraPorcentaje({ pct, color }) {
  const safePct = Math.min(100, Math.max(0, Number(pct) || 0));
  return (
    <View style={styles.barraFondo}>
      <View
        style={[
          styles.barraRelleno,
          { width: `${safePct}%`, backgroundColor: color || '#F59E0B' },
        ]}
      />
    </View>
  );
}

function RadialProgress({
  percentage = 0,
  color = '#F59E0B',
  trackColor,
  size = 100,
  strokeWidth = 9,
  showLabel = true,
}) {
  const safePct = Math.min(100, Math.max(0, Number(percentage) || 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (safePct / 100) * circumference;
  const bgTrackColor = trackColor || `${color}28`;

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={bgTrackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>

      {showLabel && (
        <View style={styles.radialCenterLabel} pointerEvents="none">
          <Text style={[styles.radialPctText, { color }]}>
            {Math.round(safePct)}%
          </Text>
        </View>
      )}
    </View>
  );
}

export default function AsistenciaDirisModal({
  visible,
  onClose,
  onOpenQr,
  onOpenCodigo,
  onGoToAsistenciaDiris,
}) {
  const [token, setToken] = useState(null);
  const [dirigentes, setDirigentes] = useState([]);
  const [dirigenteSeleccionado, setDirigenteSeleccionado] = useState(null);
  const [desdeDirigente, setDesdeDirigente] = useState(hace30Dias());
  const [hastaDirigente, setHastaDirigente] = useState(hoy());
  const [resultadoDirigente, setResultadoDirigente] = useState(null);
  const [cargandoDirigente, setCargandoDirigente] = useState(false);
  const [cargandoLista, setCargandoLista] = useState(false);
  const [mostrarResultados, setMostrarResultados] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('token').then(setToken);
  }, []);

  const cargarDirigentes = useCallback(async () => {
    if (!token) return;
    setCargandoLista(true);
    try {
      const res = await fetch(`${API_URL}/dirigentes`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setDirigentes(data.filter((d) => d.rol !== 'Asesoría'));
      }
    } catch (e) {
      console.error('Error cargando dirigentes:', e);
    } finally {
      setCargandoLista(false);
    }
  }, [token]);

  useEffect(() => {
    if (visible) {
      cargarDirigentes();
    }
  }, [visible, cargarDirigentes]);

  const buscarDirigente = async () => {
    if (!dirigenteSeleccionado) return;
    if (!desdeDirigente || !hastaDirigente) {
      const msg = 'Por favor selecciona ambas fechas';
      Platform.OS === 'web' ? alert(msg) : Alert.alert('Atención', msg);
      return;
    }
    if (desdeDirigente > hastaDirigente) {
      const msg = 'La fecha de inicio no puede ser mayor que la fecha final';
      Platform.OS === 'web' ? alert(msg) : Alert.alert('Fechas inválidas', msg);
      return;
    }
    setCargandoDirigente(true);
    setResultadoDirigente(null);
    try {
      const res = await fetch(
        `${API_URL}/asistencia/dirigente/${dirigenteSeleccionado.id_dirigente}/buscar?desde=${desdeDirigente}&hasta=${hastaDirigente}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Error del servidor');
      setResultadoDirigente(json);
      setMostrarResultados(true);
    } catch (err) {
      const msg = err.message || 'Error al buscar dirigente';
      Platform.OS === 'web' ? alert(msg) : Alert.alert('Error', msg);
    } finally {
      setCargandoDirigente(false);
    }
  };

  const limpiarSeleccion = () => {
    setDirigenteSeleccionado(null);
    setResultadoDirigente(null);
    setMostrarResultados(false);
    setDesdeDirigente(hace30Dias());
    setHastaDirigente(hoy());
  };

  const volverAlMenu = () => {
    limpiarSeleccion();
  };

  if (!visible) return null;

  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalBox}>
          <View style={styles.headerRow}>
            <View style={styles.iconContainer}>
              <Ionicons name="checkbox-outline" size={24} color="#D97706" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.modalBoxTitle}>Asistencia de Dirigentes</Text>
              <Text style={styles.modalBoxSub}>Toma o verifica el registro actual</Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeIconBtn}
              activeOpacity={0.7}
            >
              <Ionicons name="close" size={20} color="#475569" />
            </TouchableOpacity>
          </View>

          {!mostrarResultados ? (
            <>
              <View style={styles.qrCodeRow}>
                <TouchableOpacity
                  style={styles.btnQR}
                  onPress={() => {
                    onClose();
                    onOpenQr();
                  }}
                  activeOpacity={0.85}
                >
                  <Ionicons name="qr-code-outline" size={22} color="#B45309" />
                  <Text style={styles.btnTextOrange}>Escanear QR</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.btnCodigo}
                  onPress={() => {
                    onClose();
                    onOpenCodigo();
                  }}
                  activeOpacity={0.85}
                >
                  <Ionicons name="keypad-outline" size={22} color="#1E293B" />
                  <Text style={styles.btnTextDark}>Ingresar código</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.btnVerAsistencia}
                onPress={() => {
                  onClose();
                  onGoToAsistenciaDiris();
                }}
                activeOpacity={0.85}
              >
                <Ionicons name="calendar-outline" size={18} color="#B45309" />
                <Text style={styles.btnTextOrange}>Asistencia Dirigentes</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.btnPorcentajeDirigentes}
                onPress={() => setMostrarResultados(true)}
                activeOpacity={0.85}
              >
                <Ionicons name="bar-chart-outline" size={18} color="#0D9488" />
                <Text style={styles.btnTextTeal}>Porcentaje de asistencia</Text>
              </TouchableOpacity>
            </>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.searchView}>
                <View style={styles.searchHeader}>
                  <TouchableOpacity
                    onPress={volverAlMenu}
                    style={styles.backBtn}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="chevron-back" size={24} color="#64748B" />
                  </TouchableOpacity>
                  <Text style={styles.searchTitle}>Consultar Asistencia</Text>
                  <View style={{ width: 44 }} />
                </View>

                {cargandoLista ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#D97706" />
                    <Text style={styles.loadingText}>Cargando dirigentes...</Text>
                  </View>
                ) : (
                  <>
                    <Text style={styles.buscarLabel}>Seleccionar Dirigente</Text>
                    <ScrollView style={styles.tribuLista} showsVerticalScrollIndicator={false}>
                      {dirigentes.map((d) => {
                        const selected =
                          dirigenteSeleccionado?.id_dirigente === d.id_dirigente;
                        return (
                          <TouchableOpacity
                            key={d.id_dirigente}
                            style={[
                              styles.tribuItem,
                              selected && styles.tribuItemSelected,
                            ]}
                            onPress={() => {
                              setDirigenteSeleccionado(d);
                              setResultadoDirigente(null);
                            }}
                            activeOpacity={0.7}
                          >
                            <Ionicons
                              name="person"
                              size={14}
                              color={selected ? '#B45309' : '#64748B'}
                            />
                            <View style={{ flex: 1 }}>
                              <Text
                                style={[
                                  styles.tribuNombreItem,
                                  selected && styles.tribuNombreItemSelected,
                                ]}
                              >
                                {d.nombre} {d.apellido}
                              </Text>
                              {d.comite ? (
                                <Text style={{ fontSize: 11, color: '#94A3B8' }}>
                                  {d.comite}
                                </Text>
                              ) : null}
                            </View>
                            {selected && (
                              <Ionicons
                                name="checkmark-circle"
                                size={18}
                                color="#D97706"
                              />
                            )}
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>

                    {dirigenteSeleccionado && (
                      <View style={styles.seleccionCard}>
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          <View>
                            <Text style={styles.seleccionNombre}>
                              {dirigenteSeleccionado.nombre}{' '}
                              {dirigenteSeleccionado.apellido}
                            </Text>
                            <Text style={styles.seleccionTribu}>
                              {dirigenteSeleccionado.rol}
                              {dirigenteSeleccionado.comite
                                ? ` · ${dirigenteSeleccionado.comite}`
                                : ''}
                            </Text>
                          </View>
                          <TouchableOpacity
                            onPress={() => {
                              setDirigenteSeleccionado(null);
                              setResultadoDirigente(null);
                            }}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                          >
                            <Ionicons name="close-circle" size={22} color="#94A3B8" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}

                    <View style={styles.fechasRow}>
                      <DateField
                        label="Desde"
                        value={desdeDirigente}
                        onChange={setDesdeDirigente}
                      />
                      <View style={{ width: 12 }} />
                      <DateField
                        label="Hasta"
                        value={hastaDirigente}
                        onChange={setHastaDirigente}
                      />
                    </View>

                    <TouchableOpacity
                      style={[
                        styles.buscarBtn,
                        (cargandoDirigente || !dirigenteSeleccionado) && {
                          opacity: 0.6,
                        },
                      ]}
                      onPress={buscarDirigente}
                      disabled={cargandoDirigente || !dirigenteSeleccionado}
                      activeOpacity={0.85}
                    >
                      {cargandoDirigente ? (
                        <ActivityIndicator color="#fff" size="small" />
                      ) : (
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 8,
                          }}
                        >
                          <Ionicons name="search" size={18} color="#fff" />
                          <Text style={styles.buscarBtnText}>Buscar</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  </>
                )}

                {resultadoDirigente && (
                  <View style={styles.resultadoCard}>
                    <Text style={styles.resultadoTitulo}>
                      {resultadoDirigente.dirigente?.nombre}{' '}
                      {resultadoDirigente.dirigente?.apellido}
                    </Text>
                    <Text style={styles.resultadoSubtitulo}>
                      Período: {formatDate(resultadoDirigente.desde)} —{' '}
                      {formatDate(resultadoDirigente.hasta)}
                    </Text>

                    <View style={styles.ringsContainer}>
                      <View style={styles.ringItem}>
                        <RadialProgress
                          percentage={resultadoDirigente.porcentaje_global}
                          color="#F59E0B"
                          size={100}
                          strokeWidth={9}
                        />
                        <View style={styles.ringInfo}>
                          <Text style={styles.ringLabel}>Asistencia Global</Text>
                          <Text style={styles.ringValue}>
                            {Number(resultadoDirigente.porcentaje_global ?? 0).toFixed(1)}%
                          </Text>
                          <Text style={styles.ringDetail}>
                            {resultadoDirigente.total_asistencias ?? 0} /{' '}
                            {resultadoDirigente.total_posibles ?? 0} días
                          </Text>
                        </View>
                      </View>

                      {resultadoDirigente.desde && resultadoDirigente.hasta && (
                        <View style={styles.ringItem}>
                          <RadialProgress
                            percentage={resultadoDirigente.porcentaje_rango}
                            color="#10B981"
                            size={100}
                            strokeWidth={9}
                          />
                          <View style={styles.ringInfo}>
                            <Text style={styles.ringLabel}>En el Período</Text>
                            <Text style={styles.ringValue}>
                              {Number(resultadoDirigente.porcentaje_rango ?? 0).toFixed(1)}%
                            </Text>
                            <Text style={styles.ringDetail}>
                              {resultadoDirigente.rango_presentes ?? 0} /{' '}
                              {resultadoDirigente.rango_posibles ?? 0} días
                            </Text>
                          </View>
                        </View>
                      )}
                    </View>
                  </View>
                )}
              </View>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    width: '100%',
    maxWidth: 400,
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 15,
    elevation: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 12,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FEF3C7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  modalBoxTitle: {
    fontWeight: '700',
    fontSize: 16,
    color: '#1E293B',
  },
  modalBoxSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  closeIconBtn: {
    backgroundColor: '#F1F5F9',
    padding: 6,
    borderRadius: 10,
  },
  qrCodeRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  btnQR: {
    flex: 1,
    backgroundColor: '#FEF3C7',
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  btnCodigo: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  btnVerAsistencia: {
    width: '100%',
    backgroundColor: '#FEF3C7',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  btnPorcentajeDirigentes: {
    width: '100%',
    backgroundColor: '#F0FDFA',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#99F6E4',
    marginTop: 8,
  },
  btnTextDark: {
    textAlign: 'center',
    color: '#1E293B',
    fontWeight: '700',
    fontSize: 13,
  },
  btnTextOrange: {
    textAlign: 'center',
    color: '#B45309',
    fontWeight: '700',
    fontSize: 13,
  },
  btnTextTeal: {
    textAlign: 'center',
    color: '#0D9488',
    fontWeight: '700',
    fontSize: 13,
  },
  searchView: {
    width: '100%',
  },
  searchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 12,
  },
  backBtn: {
    padding: 4,
  },
  searchTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    textAlign: 'center',
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    color: '#64748B',
    fontSize: 14,
  },
  buscarLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  tribuLista: {
    maxHeight: 180,
    marginBottom: 12,
  },
  tribuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    marginBottom: 6,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  tribuItemSelected: {
    backgroundColor: '#FEF3C7',
    borderColor: '#FCD34D',
  },
  tribuNombreItem: {
    fontSize: 14,
    fontWeight: '500',
    color: '#334155',
  },
  tribuNombreItemSelected: {
    color: '#B45309',
    fontWeight: '700',
  },
  seleccionCard: {
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  seleccionNombre: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
  },
  seleccionTribu: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  fechasRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  dateField: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 13,
    color: '#475569',
    marginBottom: 6,
    fontWeight: '600',
  },
  nativeDateInput: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#F8FAFC',
    flexDirection: 'row',
    alignItems: 'center',
  },
  buscarBtn: {
    backgroundColor: '#D97706',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#D97706',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  buscarBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  resultadoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  resultadoTitulo: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 4,
  },
  resultadoSubtitulo: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 12,
  },
  barraFondo: {
    height: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: 4,
    overflow: 'hidden',
  },
  barraRelleno: {
    height: 6,
    borderRadius: 4,
  },
  radialCenterLabel: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radialPctText: {
    fontSize: 16,
    fontWeight: '800',
  },
  ringsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 8,
    paddingHorizontal: 8,
  },
  ringItem: {
    alignItems: 'center',
    flex: 1,
  },
  ringInfo: {
    marginTop: 10,
    alignItems: 'center',
  },
  ringLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  ringValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1E293B',
    marginTop: 4,
  },
  ringDetail: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
    textAlign: 'center',
  },
});