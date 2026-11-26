import { Modal, View, Text, TouchableOpacity, StyleSheet, Alert, Platform, Image, ScrollView, Dimensions } from 'react-native';
import { useState, useEffect, useMemo } from 'react';
import { API_URL } from '../api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const MODAL_MAX_HEIGHT = SCREEN_HEIGHT * 0.8;
const SCROLL_MAX_HEIGHT = MODAL_MAX_HEIGHT - 230;

const rolOptions = [
  { label: 'Seleccionar rol', value: '' },
  { label: 'Coordinación', value: 'Coordinación' },
  { label: 'Nombrado', value: 'Nombrado' },
  { label: 'En servicio', value: 'En servicio' },
  { label: 'Dirigente', value: 'Dirigente' },
  { label: 'Levitando', value: 'Levitando' },
];

const comiteOptions = [
  { label: 'Seleccionar comité', value: '' },
  { label: 'Asistencia', value: 'Asistencia' },
  { label: 'Religioso', value: 'Religioso' },
  { label: 'Puntos', value: 'Puntos' },
  { label: 'Integración', value: 'Integración' },
  { label: 'Redes', value: 'Redes' },
];

const cursoOptions = [
  { label: 'Seleccionar curso', value: '' },
  { label: 'Sinaí', value: 'Sinaí' },
  { label: 'Ágape', value: 'Ágape' },
  { label: 'Ajaraí', value: 'Ajaraí' },
  { label: 'Iniciados', value: 'Iniciados' },
];

function CustomSelect({ label, value, options, onSelect, disabled }) {
  const [modalVisible, setModalVisible] = useState(false);
  const selectedLabel = options.find(o => o.value === value)?.label || 'Seleccionar';
  const hasValue = value !== '' && value !== 0 && value !== null && value !== undefined;

  return (
    <>
      <Text style={styles.pickerLabel}>{label}</Text>
      <TouchableOpacity
        style={[
          styles.customSelect,
          !hasValue && styles.customSelectPlaceholder,
          disabled && styles.customSelectDisabled,
        ]}
        onPress={() => !disabled && setModalVisible(true)}
        activeOpacity={0.8}
      >
        <Text style={{ color: hasValue ? '#333' : '#999', flex: 1, fontSize: 15 }}>
          {selectedLabel}
        </Text>
        <Ionicons name="chevron-down" size={16} color={disabled ? '#ccc' : '#999'} />
      </TouchableOpacity>

      <Modal transparent animationType="fade" visible={modalVisible} onRequestClose={() => setModalVisible(false)}>
        <TouchableOpacity
          style={styles.selectOverlay}
          activeOpacity={1}
          onPress={() => setModalVisible(false)}
        >
          <View style={styles.selectModalContent}>
            <View style={styles.selectModalHandle} />
            <Text style={styles.selectModalTitle}>{label}</Text>
            <ScrollView
              style={styles.selectModalScroll}
              showsVerticalScrollIndicator={false}
            >
              {options.map((opt) => (
                <TouchableOpacity
                  key={String(opt.value)}
                  style={[styles.selectOption, value === opt.value && styles.selectOptionActive]}
                  onPress={() => {
                    onSelect(opt.value);
                    setModalVisible(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    styles.selectOptionText,
                    value === opt.value && styles.selectOptionTextActive,
                  ]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

export default function DirigenteModal({ visible, dirigente, onClose, onSaved }) {
  const [rol, setRol] = useState('');
  const [comite, setComite] = useState('');
  const [idTribu, setIdTribu] = useState(0);
  const [idTribuSecundaria, setIdTribuSecundaria] = useState(0);
  const [curso, setCurso] = useState('');
  const [tribus, setTribus] = useState([]);
  const [comitesDisponibles, setComitesDisponibles] = useState([
    'Asistencia', 'Religioso', 'Puntos', 'Integración', 'Redes', 'Económico'
  ]);

  const comiteOptions = useMemo(() => [
    { label: 'Seleccionar comité', value: '' },
    ...comitesDisponibles.map(c => {
      const val = typeof c === 'string' ? c : (c?.nombre || '');
      return { label: val, value: val };
    })
  ], [comitesDisponibles]);

  const tribusOrdenadas = useMemo(
    () => [...tribus].sort((a, b) => a.id_tribu - b.id_tribu),
    [tribus]
  );

  const tribuOptions = useMemo(
    () => [{ label: 'Seleccionar tribu', value: 0 }, ...tribusOrdenadas.map(t => ({ label: t.nombre, value: Number(t.id_tribu) }))],
    [tribusOrdenadas]
  );

  const tribuSecundariaOptions = useMemo(
    () => [
      { label: 'Ninguna', value: 0 },
      ...tribusOrdenadas
        .filter(t => Number(t.id_tribu) !== Number(idTribu))
        .map(t => ({ label: t.nombre, value: Number(t.id_tribu) })),
    ],
    [tribusOrdenadas, idTribu]
  );

  useEffect(() => {
    if (["Coordinación"].includes(rol)) {
      setComite('Económico');
    }
  }, [rol]);

  useEffect(() => {
    fetch(`${API_URL}/tribus`)
      .then(res => res.json())
      .then(setTribus)
      .catch(() => {});

    AsyncStorage.getItem('token').then(token => {
      if (token) {
        fetch(`${API_URL}/comites`, { headers: { Authorization: `Bearer ${token}` } })
          .then(res => res.json())
          .then(data => {
            if (Array.isArray(data) && data.length > 0) {
              setComitesDisponibles(data);
            }
          })
          .catch(() => {});
      }
    });
  }, []);

  useEffect(() => {
    if (dirigente) {
      setRol(dirigente.rol || '');
      setComite(dirigente.comite || '');
      setIdTribu(dirigente.id_tribu ? Number(dirigente.id_tribu) : 0);
      setIdTribuSecundaria(dirigente.id_tribu_secundaria ? Number(dirigente.id_tribu_secundaria) : 0);
      setCurso(dirigente.curso || '');
    }
  }, [dirigente]);

  const guardarCambios = async () => {
    try {
      const res = await fetch(`${API_URL}/dirigente/${dirigente.id_dirigente}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rol, comite, id_tribu: idTribu, id_tribu_secundaria: idTribuSecundaria || null, curso: curso || null }),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || 'Error al guardar');
        return;
      }

      onSaved();
      onClose();
    } catch (error) {
      console.error(error);
      alert('Error de conexión');
    }
  };

  const eliminarDirigente = () => {
    if (Platform.OS === 'web') {
      const confirmar = window.confirm(
        '¿Estás seguro? Esta acción no se puede deshacer.'
      );
      if (confirmar) confirmarEliminacion();
    } else {
      Alert.alert(
        'Eliminar dirigente',
        '¿Estás seguro? Esta acción no se puede deshacer.',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Eliminar',
            style: 'destructive',
            onPress: confirmarEliminacion,
          },
        ]
      );
    }
  };

  const confirmarEliminacion = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const res = await fetch(`${API_URL}/dirigente/${dirigente.id_dirigente}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      let data = {};
      const text = await res.text();
      if (text) {
        try { data = JSON.parse(text); } catch (_) { }
      }

      if (!res.ok) {
        if (Platform.OS === 'web') {
          window.alert(data.message || 'Error al eliminar');
        } else {
          Alert.alert('Error', data.message || 'Error al eliminar');
        }
        return;
      }

      if (Platform.OS === 'web') {
        window.alert(`${dirigente.nombre} ${dirigente.apellido} fue eliminado correctamente.`);
        onSaved();
        onClose();
      } else {
        Alert.alert(
          'Dirigente eliminado',
          `${dirigente.nombre} ${dirigente.apellido} fue eliminado correctamente.`,
          [{ text: 'Aceptar', onPress: () => { onSaved(); onClose(); } }]
        );
      }
    } catch (error) {
      if (Platform.OS === 'web') {
        window.alert('Error de conexión');
      } else {
        Alert.alert('Error', 'Error de conexión');
      }
    }
  };

  if (!dirigente) return null;

  const esAsesor = dirigente.rol === 'Asesoría';
  const comiteDisabled = ["Coordinación"].includes(rol);

  return (
    <Modal transparent visible={visible} animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.modal}>

          {/* Contenedor de la foto del dirigente */}
          <View style={styles.avatarContainer}>
            {dirigente.foto ? (
              <Image source={{ uri: dirigente.foto }} style={styles.avatarImage} />
            ) : (
              <Ionicons name="person" size={32} color="#FFA726" />
            )}
          </View>

          <Text style={styles.title}>
            {dirigente.nombre} {dirigente.apellido}
          </Text>

          <ScrollView
            style={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {esAsesor ? (
              <View style={styles.asesorContainer}>
                <Text style={styles.asesorText}>Rol: Asesoría</Text>
                <Text style={styles.asesorSubText}>Los asesores no participan en métricas de asistencia, multas ni reportes.</Text>
              </View>
            ) : (
              <>
                <CustomSelect
                  label="Rol"
                  value={rol}
                  options={rolOptions}
                  onSelect={setRol}
                />

                {rol === "Coordinación" && (
                  <Text style={styles.notaComite}>
                    El comité es automático para este rol
                  </Text>
                )}

                <CustomSelect
                  label="Comité"
                  value={comite}
                  options={comiteOptions}
                  onSelect={setComite}
                  disabled={comiteDisabled}
                />

                <CustomSelect
                  label="Tribu"
                  value={idTribu}
                  options={tribuOptions}
                  onSelect={setIdTribu}
                />

                <CustomSelect
                  label="Tribu secundaria"
                  value={idTribuSecundaria}
                  options={tribuSecundariaOptions}
                  onSelect={setIdTribuSecundaria}
                />

                <CustomSelect
                  label="Curso"
                  value={curso}
                  options={cursoOptions}
                  onSelect={setCurso}
                />
              </>
            )}
          </ScrollView>

          <View style={styles.buttons}>
            {esAsesor ? (
              <>
                <TouchableOpacity onPress={onClose} style={styles.cancelBtn}>
                  <Text style={styles.cancelText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={eliminarDirigente} style={styles.deleteBtn}>
                  <Ionicons name="trash-outline" size={16} color="#C0392B" />
                  <Text style={styles.deleteText}>Eliminar</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity onPress={onClose} style={styles.cancelBtn}>
                  <Text style={styles.cancelText}>Cancelar</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={guardarCambios} style={styles.saveBtn}>
                  <Ionicons name="save-outline" size={16} color="#fff" />
                  <Text style={styles.saveText}>Guardar</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={eliminarDirigente} style={styles.deleteBtn}>
                  <Ionicons name="trash-outline" size={16} color="#C0392B" />
                  <Text style={styles.deleteText}>Eliminar</Text>
                </TouchableOpacity>
              </>
            )}
          </View>

        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
  },
  modal: {
    width: '90%',
    maxWidth: 500,
    maxHeight: MODAL_MAX_HEIGHT,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
  },
  scrollContent: {
    maxHeight: SCROLL_MAX_HEIGHT,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FFF3E0',
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFA726',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
    color: '#22335D',
  },
  pickerLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#555',
    marginBottom: 4,
  },
  notaComite: {
    fontSize: 12,
    color: '#888',
    marginBottom: 10,
  },
  customSelect: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    backgroundColor: '#fff',
    marginBottom: 12,
  },
  customSelectPlaceholder: {
    borderColor: '#CBD5E1',
  },
  customSelectDisabled: {
    backgroundColor: '#F1F5F9',
  },
  buttons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 15,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    color: '#64748B',
    fontWeight: '600',
    fontSize: 14,
  },
  saveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: '#FFA726',
  },
  saveText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  deleteBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: '#FFE5E5',
  },
  deleteText: {
    color: '#C0392B',
    fontWeight: 'bold',
    fontSize: 14,
  },
  asesorContainer: {
    backgroundColor: '#F0F9FF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BAE6FD',
    padding: 14,
    marginBottom: 10,
    flex: 1,
  },
  asesorText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0369A1',
    marginBottom: 4,
  },
  asesorSubText: {
    fontSize: 13,
    color: '#0C4A6E',
  },
  selectOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  selectModalContent: {
    maxWidth: 500,
    width: '90%',
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 10,
    paddingBottom: 14,
    maxHeight: SCREEN_HEIGHT * 0.6,
  },
  selectModalHandle: {
    width: 36,
    height: 4,
    backgroundColor: '#ddd',
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 8,
  },
  selectModalTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#22335D',
    textAlign: 'center',
    marginBottom: 8,
  },
  selectModalScroll: {
    maxHeight: 320,
  },
  selectOption: {
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    alignItems: 'center',
  },
  selectOptionActive: {
    backgroundColor: '#FFF3E0',
  },
  selectOptionText: {
    fontSize: 15,
    color: '#475569',
    fontWeight: '500',
  },
  selectOptionTextActive: {
    color: '#D97706',
    fontWeight: '700',
  },
});
