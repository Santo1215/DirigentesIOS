import React, { useState, useEffect, useContext } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  ScrollView,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { API_URL } from '../api';
import { UserContext } from '../context/UserContext';

export default function ModalGestionSugerencias({ visible, onClose, onUpdate }) {
  const { user } = useContext(UserContext);
  const idVotante = user?.dirigente?.id_dirigente;

  const [loading, setLoading] = useState(true);
  const [sugerencias, setSugerencias] = useState([]);
  const [procesando, setProcesando] = useState(false);

  // Sub-modal de justificación
  const [modalInputVisible, setModalInputVisible] = useState(false);
  const [sugerenciaSeleccionada, setSugerenciaSeleccionada] = useState(null);
  const [accionActual, setAccionActual] = useState('');
  const [justificacion, setJustificacion] = useState('');

  useEffect(() => {
    if (visible) cargarPendientes();
  }, [visible]);

  const cargarPendientes = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/sugerencias-puntos/pendientes?id_votante=${idVotante}`);
      if (res.ok) {
        setSugerencias(await res.json());
      } else {
        setSugerencias([]);
      }
    } catch (e) {
      console.error('Error cargando sugerencias pendientes:', e);
      setSugerencias([]);
    } finally {
      setLoading(false);
    }
  };

  const confirmarAccion = (sugerencia, accion) => {
    setSugerenciaSeleccionada(sugerencia);
    setAccionActual(accion);
    setJustificacion('');
    setModalInputVisible(true);
  };

  const ejecutarVoto = async () => {
    if (accionActual === 'Rechazada' && !justificacion.trim()) {
      Alert.alert('Motivo requerido', 'Debes escribir una justificación para rechazar la propuesta.');
      return;
    }

    setProcesando(true);
    try {
      const res = await fetch(`${API_URL}/sugerencias-puntos/${sugerenciaSeleccionada.id}/votar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_dirigente: idVotante,
          voto: accionActual,
          justificacion: justificacion.trim() || null
        })
      });

      const data = await res.json();

      if (res.ok) {
        setModalInputVisible(false);
        if (data.resultado === 'Aprobada') {
          Alert.alert('✅ Aprobada', 'La sugerencia fue aprobada por unanimidad y los puntos han sido aplicados.');
          if (onUpdate) onUpdate();
        } else if (data.resultado === 'Rechazada') {
          Alert.alert('❌ Rechazada', 'La sugerencia ha sido rechazada.');
        } else {
          Alert.alert('Voto registrado', `${data.aprobaciones}/${data.totalComite} miembros han aprobado.`);
        }
        cargarPendientes();
      } else {
        Alert.alert('Error', data.error || 'No se pudo registrar el voto.');
      }
    } catch (e) {
      Alert.alert('Error', 'Problema de conexión.');
    } finally {
      setProcesando(false);
    }
  };

  const renderProgreso = (sug) => {
    const emitidos = parseInt(sug.votos_emitidos) || 0;
    const total = parseInt(sug.total_comite) || 1;
    const pct = emitidos / total;
    return (
      <View style={styles.progresoContainer}>
        <View style={styles.progresoHeader}>
          <Ionicons name="people" size={14} color="#64748B" />
          <Text style={styles.progresoText}>{emitidos}/{total} votos</Text>
        </View>
        <View style={styles.barraFondo}>
          <View style={[styles.barraRelleno, { width: `${Math.min(pct * 100, 100)}%` }]} />
        </View>
      </View>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>Gestionar Sugerencias</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#64748B" />
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color="#22335D" style={{ marginTop: 20 }} />
          ) : sugerencias.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="checkmark-circle-outline" size={60} color="#CBD5E1" />
              <Text style={styles.emptyText}>No hay sugerencias pendientes</Text>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false}>
              {sugerencias.map((sug) => {
                const yaVote = !!sug.mi_voto;
                return (
                  <View key={sug.id} style={styles.card}>
                    {/* Cabecera */}
                    <View style={styles.cardHeader}>
                      <Text style={styles.dirigenteText}>
                        <Ionicons name="person" size={14} color="#64748B" /> {sug.dirigente_nombre} {sug.dirigente_apellido}
                      </Text>
                      <Text style={styles.tribuText}>{sug.tribus_nombres || sug.id_tribu}</Text>
                    </View>

                    {/* Badge de acción */}
                    <View style={styles.actionInfoRow}>
                      <View style={[styles.badge, sug.tipo_accion === 'sumar' ? styles.badgeSumar : styles.badgeRestar]}>
                        <Ionicons
                          name={sug.tipo_accion === 'sumar' ? 'add' : 'remove'}
                          size={16}
                          color={sug.tipo_accion === 'sumar' ? '#10B981' : '#EF4444'}
                        />
                        <Text style={[styles.badgeText, { color: sug.tipo_accion === 'sumar' ? '#10B981' : '#EF4444' }]}>
                          {sug.tipo_accion === 'sumar' ? `Sumar ${sug.puntos} pts` : 'Restar'}
                        </Text>
                      </View>

                      {/* Badge de "ya voté" */}
                      {yaVote && (
                        <View style={[styles.badge, sug.mi_voto === 'Aprobada' ? styles.badgeMiVotoAprob : styles.badgeMiVotoRech]}>
                          <Ionicons
                            name={sug.mi_voto === 'Aprobada' ? 'checkmark-circle' : 'close-circle'}
                            size={14}
                            color={sug.mi_voto === 'Aprobada' ? '#10B981' : '#EF4444'}
                          />
                          <Text style={[styles.badgeText, { color: sug.mi_voto === 'Aprobada' ? '#10B981' : '#EF4444', fontSize: 12 }]}>
                            Mi voto: {sug.mi_voto}
                          </Text>
                        </View>
                      )}
                    </View>

                    {/* Descripción */}
                    <Text style={styles.descripcionTitle}>Descripción:</Text>
                    <Text style={styles.descripcionText}>{sug.descripcion}</Text>

                    {/* Barra de progreso de votos */}
                    {renderProgreso(sug)}

                    {/* Botones */}
                    {yaVote ? (
                      <View style={styles.yaVoteContainer}>
                        <Ionicons name="information-circle-outline" size={16} color="#64748B" />
                        <Text style={styles.yaVoteText}>Ya emitiste tu voto. Esperando a los demás.</Text>
                      </View>
                    ) : (
                      <View style={styles.botonesRow}>
                        <TouchableOpacity
                          style={[styles.botonAccion, styles.botonRechazar]}
                          onPress={() => confirmarAccion(sug, 'Rechazada')}
                        >
                          <Text style={styles.textoBotonRechazar}>Rechazar</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.botonAccion, styles.botonAprobar]}
                          onPress={() => confirmarAccion(sug, 'Aprobada')}
                        >
                          <Text style={styles.textoBotonAprobar}>Aprobar</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                );
              })}
            </ScrollView>
          )}
        </View>
      </View>

      {/* Sub-modal de justificación */}
      <Modal visible={modalInputVisible} transparent animationType="fade">
        <View style={styles.overlaySubModal}>
          <View style={styles.subModal}>
            <Text style={styles.subModalTitle}>
              {accionActual === 'Aprobada' ? '✅ Aprobar Sugerencia' : '❌ Rechazar Sugerencia'}
            </Text>

            <Text style={styles.label}>
              {accionActual === 'Aprobada' ? 'Comentario (Opcional)' : 'Motivo del rechazo (Requerido)'}
            </Text>

            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder={accionActual === 'Aprobada' ? 'Buen trabajo...' : 'No cumple con los requisitos...'}
              multiline
              value={justificacion}
              onChangeText={setJustificacion}
            />

            <View style={styles.subModalBotones}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalInputVisible(false)} disabled={procesando}>
                <Text style={styles.cancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmBtn, { backgroundColor: accionActual === 'Rechazada' ? '#EF4444' : '#10B981' }]}
                onPress={ejecutarVoto}
                disabled={procesando}
              >
                {procesando ? (
                  <ActivityIndicator color="#FFF" size="small" />
                ) : (
                  <Text style={styles.confirmText}>Confirmar Voto</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: '#F8FAFC',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    height: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.1,
    shadowRadius: 15,
    elevation: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: { fontSize: 20, fontWeight: '700', color: '#0F172A' },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', marginTop: 50 },
  emptyText: { fontSize: 16, color: '#64748B', marginTop: 10, fontWeight: '500' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    flexWrap: 'wrap',
    gap: 4,
  },
  dirigenteText: { fontSize: 14, color: '#475569', fontWeight: '600' },
  tribuText: { fontSize: 12, color: '#94A3B8', fontWeight: '500' },
  actionInfoRow: { flexDirection: 'row', marginBottom: 12, gap: 8, flexWrap: 'wrap' },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
  },
  badgeSumar: { backgroundColor: '#ECFDF5', borderColor: '#D1FAE5' },
  badgeRestar: { backgroundColor: '#FEF2F2', borderColor: '#FEE2E2' },
  badgeMiVotoAprob: { backgroundColor: '#ECFDF5', borderColor: '#6EE7B7' },
  badgeMiVotoRech: { backgroundColor: '#FEF2F2', borderColor: '#FCA5A5' },
  badgeText: { fontSize: 13, fontWeight: '700' },
  descripcionTitle: { fontSize: 13, color: '#64748B', fontWeight: '600', marginBottom: 4 },
  descripcionText: { fontSize: 14, color: '#1E293B', lineHeight: 20, marginBottom: 12 },
  progresoContainer: { marginBottom: 14 },
  progresoHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  progresoText: { fontSize: 12, color: '#64748B', fontWeight: '600' },
  barraFondo: { height: 6, backgroundColor: '#E2E8F0', borderRadius: 4, overflow: 'hidden' },
  barraRelleno: { height: '100%', backgroundColor: '#22335D', borderRadius: 4 },
  botonesRow: { flexDirection: 'row', gap: 10 },
  botonAccion: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center', borderWidth: 1 },
  botonRechazar: { backgroundColor: '#FFF', borderColor: '#EF4444' },
  textoBotonRechazar: { color: '#EF4444', fontWeight: '700', fontSize: 14 },
  botonAprobar: { backgroundColor: '#10B981', borderColor: '#10B981' },
  textoBotonAprobar: { color: '#FFF', fontWeight: '700', fontSize: 14 },
  yaVoteContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F1F5F9',
    padding: 10,
    borderRadius: 10,
  },
  yaVoteText: { fontSize: 13, color: '#64748B', flex: 1 },
  overlaySubModal: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  subModal: { width: '90%', backgroundColor: '#FFF', borderRadius: 20, padding: 24 },
  subModalTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A', marginBottom: 16 },
  label: { fontSize: 14, color: '#475569', marginBottom: 8, fontWeight: '500' },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    backgroundColor: '#F8FAFC',
    color: '#1E293B',
  },
  textArea: { minHeight: 100, textAlignVertical: 'top' },
  subModalBotones: { flexDirection: 'row', gap: 12, marginTop: 20 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center' },
  cancelText: { color: '#64748B', fontWeight: '700' },
  confirmBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  confirmText: { color: '#FFF', fontWeight: '700' },
});
