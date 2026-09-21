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
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function ModalPuntos({ visible, onClose, tribus, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [tribusSeleccionadas, setTribusSeleccionadas] = useState([]);
  const [tipoAccion, setTipoAccion] = useState('sumar'); // 'sumar' o 'restar'
  const [puntos, setPuntos] = useState(1); // 1 a 3
  const [descripcion, setDescripcion] = useState('');
  
  const { user } = useContext(UserContext);

  useEffect(() => {
    if (visible) {
      setTribusSeleccionadas([]);
      setTipoAccion('sumar');
      setPuntos(1);
      setDescripcion('');
    }
  }, [visible]);

  const toggleTribu = (idTribu) => {
    setTribusSeleccionadas(prev => 
      prev.includes(idTribu)
        ? prev.filter(id => id !== idTribu)
        : [...prev, idTribu]
    );
  };

  const enviarSugerencia = async () => {
    if (tribusSeleccionadas.length === 0) {
      Alert.alert('Faltan datos', 'Por favor, selecciona al menos una tribu.');
      return;
    }
    if (!descripcion.trim()) {
      Alert.alert('Faltan datos', 'Por favor, añade una descripción detallada de la acción.');
      return;
    }
    
    setLoading(true);
    try {
      const payload = {
        id_dirigente: user.dirigente.id_dirigente || user.dirigente.id,
        id_tribu: tribusSeleccionadas.join(','),
        tipo_accion: tipoAccion,
        puntos: tipoAccion === 'sumar' ? puntos : null,
        descripcion
      };

      const res = await fetch(`${API_URL}/sugerencias-puntos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        Alert.alert('¡Sugerencia enviada!', 'La sugerencia ha sido enviada al comité de Puntos exitosamente.');
        if (onSuccess) onSuccess();
      } else {
        const errorData = await res.json().catch(() => ({}));
        Alert.alert('Error', errorData.message || 'No se pudo enviar la sugerencia.');
      }
    } catch (e) {
      Alert.alert('Error', 'Problema de conexión al enviar la sugerencia.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>Sugerir Puntos</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
            <Text style={styles.label}>Seleccionar Tribus</Text>
            <ScrollView style={styles.tribusList} showsVerticalScrollIndicator={false} nestedScrollEnabled={true}>
              {tribus && tribus.map(t => {
                const isSelected = tribusSeleccionadas.includes(t.id_tribu);
                return (
                  <TouchableOpacity
                    key={t.id_tribu}
                    style={[styles.tribuItem, isSelected && styles.tribuItemSelected]}
                    onPress={() => toggleTribu(t.id_tribu)}
                  >
                    <View style={styles.tribuItemLeft}>
                      <Ionicons
                        name={isSelected ? 'checkbox' : 'checkbox-outline'}
                        size={24}
                        color={isSelected ? '#22335D' : '#CBD5E1'}
                      />
                      <Text style={[styles.tribuName, isSelected && styles.tribuNameSelected]}>
                        {t.nombre_tribu || t.nombre || `Tribu ${t.id_tribu}`}
                      </Text>
                    </View>
                    <View style={[styles.checkCircle, isSelected && styles.checkCircleActive]}>
                      {isSelected && <Ionicons name="checkmark" size={16} color="#FFF" />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.label}>Tipo de Acción</Text>
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.actionBtn, tipoAccion === 'sumar' && styles.actionBtnActiveSumar]}
                onPress={() => setTipoAccion('sumar')}
              >
                <Ionicons name="add-circle-outline" size={20} color={tipoAccion === 'sumar' ? '#FFF' : '#10B981'} />
                <Text style={[styles.actionText, tipoAccion === 'sumar' && { color: '#FFF' }]}>Sumar</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.actionBtn, tipoAccion === 'restar' && styles.actionBtnActiveRestar]}
                onPress={() => setTipoAccion('restar')}
              >
                <Ionicons name="remove-circle-outline" size={20} color={tipoAccion === 'restar' ? '#FFF' : '#EF4444'} />
                <Text style={[styles.actionText, tipoAccion === 'restar' && { color: '#FFF' }]}>Restar</Text>
              </TouchableOpacity>
            </View>

            {tipoAccion === 'sumar' && (
              <>
                <Text style={styles.label}>Puntos a sugerir (1 a 3)</Text>
                <View style={styles.pointsRow}>
                  {[1, 2, 3].map(val => (
                    <TouchableOpacity
                      key={val}
                      style={[styles.pointBtn, puntos === val && styles.pointBtnActive]}
                      onPress={() => setPuntos(val)}
                    >
                      <Text style={[styles.pointText, puntos === val && { color: '#FFF' }]}>+{val}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {tipoAccion === 'restar' && (
              <View style={styles.restarInfoContainer}>
                <Ionicons name="information-circle" size={20} color="#EF4444" style={{marginRight: 8}}/>
                <Text style={styles.restarInfoText}>
                  Se solicitará restar puntos. La cantidad específica será determinada por el comité.
                </Text>
              </View>
            )}

            <Text style={styles.label}>Descripción detallada de la acción</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Explica detalladamente por qué se sugieren estos puntos..."
              placeholderTextColor="#94A3B8"
              multiline
              value={descripcion}
              onChangeText={setDescripcion}
            />

            <View style={styles.actions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.8}>
                <Text style={styles.cancelText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.confirmBtn} onPress={enviarSugerencia} activeOpacity={0.8} disabled={loading}>
                {loading ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <Text style={styles.confirmText}>Enviar</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    width: '90%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 10,
    maxHeight: '90%',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 8,
    marginTop: 15,
  },
  tribusList: {
    maxHeight: 200,
    marginBottom: 16,
  },
  tribuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    marginBottom: 8,
  },
  tribuItemSelected: {
    borderColor: '#22335D',
    backgroundColor: '#EFF2F9',
  },
  tribuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  tribuName: {
    fontSize: 15,
    color: '#1E293B',
    fontWeight: '500',
  },
  tribuNameSelected: {
    color: '#22335D',
    fontWeight: '600',
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleActive: {
    backgroundColor: '#22335D',
    borderColor: '#22335D',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    gap: 8,
  },
  actionBtnActiveSumar: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  actionBtnActiveRestar: {
    backgroundColor: '#EF4444',
    borderColor: '#EF4444',
  },
  actionText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#475569',
  },
  pointsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  pointBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
  },
  pointBtnActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  pointText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#475569',
  },
  restarInfoContainer: {
    flexDirection: 'row',
    backgroundColor: '#FEF2F2',
    padding: 12,
    borderRadius: 12,
    marginTop: 15,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    alignItems: 'center',
  },
  restarInfoText: {
    flex: 1,
    fontSize: 13,
    color: '#991B1B',
    lineHeight: 18,
  },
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
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  cancelText: {
    color: '#64748B',
    fontWeight: '700',
    fontSize: 15,
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#22335D',
    alignItems: 'center',
  },
  confirmText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});