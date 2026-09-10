import { useEffect, useState, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BottomNav from '../components/navbar';
import SectionTitle from '../components/TituloSeccion';
import WaveBackground from '../components/WaveBackground';
import FechaPicker from '../components/FechaPicker';
import { UserContext } from '../context/UserContext';
import { API_URL } from '../api';

const CARGOS_ORDEN = ['Jefe', 'Subjefe', 'Líder'];

const TRIBU_COLORS = {
  Judá: { bg: '#57B9FF', text: 'black' },
  Levi: { bg: '#ED2100', text: 'black' },
  Zabulón: { bg: '#002A85', text: 'white' },
  Dan: { bg: '#000000', text: 'white' },
  Aser: { bg: '#88E788', text: 'black' },
  Gad: { bg: '#0F3D3E', text: 'white' },
  Simeón: { bg: '#40E0D0', text: 'black' },
  Neftalí: { bg: '#FF891B', text: 'black' },
  Benjamín: { bg: '#960D32', text: 'white' },
  José: { bg: '#D7D7D7', text: 'black' },
  Isacar: { bg: '#A745D6', text: 'white' },
  Rubén: { bg: '#06402B', text: 'white' },
};

const getTribuColors = (nombreTribu, colorHex) => {
  if (colorHex && /^#([0-9A-F]{3}){1,2}$/i.test(colorHex)) {
    return { bg: colorHex, text: '#fff' };
  }
  return TRIBU_COLORS[nombreTribu] || { bg: '#FF8C42', text: '#fff' };
};

function hoy() {
  return new Date().toISOString().slice(0, 10);
}

export default function Sinai({ navigation }) {
  const { user } = useContext(UserContext);
  const [exoditos, setExoditos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(null);
  const [fecha, setFecha] = useState(hoy());
  const [presentesSinai, setPresentesSinai] = useState([]);
  const [enviando, setEnviando] = useState(false);
  const [cargandoAsistencia, setCargandoAsistencia] = useState(false);
  const [fechaActual, setFechaActual] = useState(hoy());

  useEffect(() => {
    AsyncStorage.getItem('token').then(setToken);
  }, []);

  useEffect(() => {
    if (!token) return;
    cargarExoditos();
  }, [token]);

  const cargarExoditos = async () => {
    try {
      const res = await fetch(`${API_URL}/exoditos/sinai`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setExoditos(Array.isArray(data) ? data : []);
      } else {
        setExoditos([]);
      }
    } catch (err) {
      console.error('Error cargando exoditos:', err);
      setExoditos([]);
    } finally {
      setLoading(false);
    }
  };

  const cargarAsistenciaSinai = async (fechaConsulta) => {
    setCargandoAsistencia(true);
    try {
      const res = await fetch(`${API_URL}/asistencia/exoditos/sinai/${fechaConsulta}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const asistencia = await res.json();
        const ids = Array.isArray(asistencia)
          ? asistencia.filter(a => a.estado === 'Sinaí').map(a => a.id_exodito)
          : [];
        setPresentesSinai(ids);
      } else {
        setPresentesSinai([]);
      }
    } catch (err) {
      console.error('Error cargando asistencia Sinaí:', err);
      setPresentesSinai([]);
    } finally {
      setCargandoAsistencia(false);
    }
  };

  const handleFechaChange = (nuevaFechaObj) => {
    const fechaStr = nuevaFechaObj.toISOString().slice(0, 10);
    setFecha(fechaStr);
    cargarAsistenciaSinai(fechaStr);
  };

  const toggleSinai = (idExodito) => {
    setPresentesSinai(prev =>
      prev.includes(idExodito)
        ? prev.filter(id => id !== idExodito)
        : [...prev, idExodito]
    );
  };

  const enviarAsistencia = async () => {
    setEnviando(true);
    try {
      const res = await fetch(`${API_URL}/asistencia/exoditos/sinai`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          asistencias: presentesSinai.map(id => ({ id_exodito: id })),
          fecha,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        Alert.alert('Error', data.error || 'No se pudo registrar asistencia Sinaí');
        return;
      }

      setFechaActual(fecha);
      Alert.alert('Éxito', `Asistencia Sinaí enviada para ${fecha}`);
    } catch (err) {
      Alert.alert('Error', 'No se pudo conectar con el servidor.');
    } finally {
      setEnviando(false);
    }
  };

  const confirmarEliminarAsistencia = () => {
    if (Platform.OS === 'web') {
      if (window.confirm('¿Eliminar toda la asistencia Sinaí registrada?')) {
        eliminarAsistenciaSinai();
      }
    } else {
      Alert.alert(
        'Eliminar asistencia Sinaí',
        '¿Estás seguro? Esta acción no se puede deshacer.',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Eliminar', style: 'destructive', onPress: eliminarAsistenciaSinai },
        ]
      );
    }
  };

  const eliminarAsistenciaSinai = async () => {
    try {
      const res = await fetch(`${API_URL}/asistencia/exoditos/sinai`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setPresentesSinai([]);
        Alert.alert('Éxito', data.mensaje || 'Asistencia Sinaí eliminada');
      } else {
        Alert.alert('Error', data.error || 'No se pudo eliminar la asistencia Sinaí');
      }
    } catch (err) {
      Alert.alert('Error', 'No se pudo conectar con el servidor.');
    }
  };

  const agrupadosPorTribu = exoditos.reduce((acc, item) => {
    const tribu = item.tribu || 'Sin tribu';
    if (!acc[tribu]) {
      acc[tribu] = {
        items: [],
        colors: getTribuColors(tribu, item.color_hex),
      };
    }
    acc[tribu].items.push(item);
    return acc;
  }, {});

  const tribusOrdenadas = Object.keys(agrupadosPorTribu);

  const ordenarCargos = (lista) => {
    return [...lista].sort((a, b) => {
      const idxA = CARGOS_ORDEN.indexOf(a.cargo);
      const idxB = CARGOS_ORDEN.indexOf(b.cargo);
      const pesoA = idxA === -1 ? CARGOS_ORDEN.length : idxA;
      const pesoB = idxB === -1 ? CARGOS_ORDEN.length : idxB;
      return pesoA - pesoB;
    });
  };

  const renderExodito = (item) => {
    const marcado = presentesSinai.includes(item.id_exodito);
    return (
      <TouchableOpacity
        key={item.id_exodito}
        style={[styles.exoditoCard, marcado && styles.exoditoCardMarcado]}
        onPress={() => toggleSinai(item.id_exodito)}
        activeOpacity={0.7}
      >
        <View style={styles.exoditoInfo}>
          <View style={[styles.avatarContainer, marcado && styles.avatarContainerMarcado]}>
            <Ionicons name="person" size={22} color={marcado ? '#fff' : '#FF8C42'} />
          </View>
          <View style={styles.exoditoTextContainer}>
            <Text style={styles.exoditoNombre}>
              {item.nombre} {item.apellido}
            </Text>
            <Text style={styles.exoditoCargo}>{item.cargo}</Text>
          </View>
        </View>
        {marcado && (
          <Ionicons name="checkmark-circle" size={22} color="#10B981" />
        )}
      </TouchableOpacity>
    );
  };

  const exoditosMarcados = exoditos.filter(e => presentesSinai.includes(e.id_exodito));
  const agrupadosMarcados = exoditosMarcados.reduce((acc, item) => {
    const tribu = item.tribu || 'Sin tribu';
    if (!acc[tribu]) acc[tribu] = [];
    acc[tribu].push(item);
    return acc;
  }, {});
  const tribusMarcadasOrdenadas = Object.keys(agrupadosMarcados).sort();

  const renderResumen = () => {
    if (exoditosMarcados.length === 0) return null;
    return (
      <View style={styles.resumenContainer}>
        <View style={styles.resumenHeader}>
          <View style={styles.resumenIconContainer}>
            <Ionicons name="checkmark-done" size={18} color="#fff" />
          </View>
          <Text style={styles.resumenTitle}>
            {exoditosMarcados.length} {exoditosMarcados.length === 1 ? 'integrante' : 'integrantes'} marcados
          </Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.resumenList}
        >
          {tribusMarcadasOrdenadas.map(tribu => (
            <View key={tribu} style={styles.resumenTribuBlock}>
              <Text style={styles.resumenTribuNombre}>{tribu}</Text>
              {agrupadosMarcados[tribu].map(item => (
                <View key={item.id_exodito} style={styles.resumenChip}>
                  <Text style={styles.resumenChipText}>
                    {item.nombre} {item.apellido}
                  </Text>
                  <Text style={styles.resumenChipCargo}>{item.cargo}</Text>
                </View>
              ))}
            </View>
          ))}
        </ScrollView>
      </View>
    );
  };

  const fechaObj = new Date(fecha + 'T12:00:00');

  return (
    <View style={styles.container}>
      <SectionTitle title="Sinaí" />

      <View style={styles.datePickerWrapper}>
        <FechaPicker fechaObj={fechaObj} onFechaChange={handleFechaChange} />
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <Text style={styles.loadingText}>Cargando...</Text>
        </View>
      ) : tribusOrdenadas.length === 0 ? (
        <View style={styles.centerContainer}>
          <Ionicons name="people-circle-outline" size={64} color="#FFD5B0" />
          <Text style={styles.emptyTitle}>Sin jefatura registrada</Text>
          <Text style={styles.emptySubtitle}>
            No hay exoditos con cargo Jefe, Subjefe o Líder.
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {renderResumen()}
          {cargandoAsistencia && (
            <View style={styles.loadingFechaContainer}>
              <Text style={styles.loadingFechaText}>Cargando asistencia...</Text>
            </View>
          )}
          {tribusOrdenadas.map((tribu) => {
            const { items, colors } = agrupadosPorTribu[tribu];
            return (
              <View key={tribu} style={styles.tribuBlock}>
                <View style={[styles.tribuHeader, { backgroundColor: colors.bg }]}>
                  <Text style={[styles.tribuNombre, { color: colors.text }]}>{tribu}</Text>
                </View>
                <View style={styles.tribuContent}>
                  {ordenarCargos(items).map(renderExodito)}
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}

      <View style={styles.bottomActions}>
        <TouchableOpacity
          style={[styles.btnEnviar, enviando && styles.btnEnviarDisabled]}
          onPress={enviarAsistencia}
          activeOpacity={0.85}
          disabled={enviando}
        >
          <Ionicons name="send" size={20} color="#fff" />
          <Text style={styles.btnEnviarText}>
            {enviando ? 'Enviando...' : 'Enviar Asistencia'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.btnEliminar}
          onPress={confirmarEliminarAsistencia}
          activeOpacity={0.85}
        >
          <Ionicons name="trash-outline" size={20} color="#fff" />
          <Text style={styles.btnEliminarText}>Eliminar</Text>
        </TouchableOpacity>
      </View>

      <WaveBackground style={{ pointerEvents: 'none' }} />
      <BottomNav navigation={navigation} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    paddingTop: 30,
    zIndex: 1,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  loadingText: {
    fontSize: 16,
    color: '#64748B',
    fontWeight: '600',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#475569',
    marginTop: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  content: {
    padding: 16,
    paddingBottom: 160,
  },
  datePickerWrapper: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 12,
  },
  loadingFechaContainer: {
    padding: 12,
    alignItems: 'center',
  },
  loadingFechaText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  tribuBlock: {
    marginBottom: 16,
    borderRadius: 16,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
    overflow: 'hidden',
  },
  tribuHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 10,
  },
  tribuIconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tribuNombre: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  tribuContent: {
    padding: 12,
    gap: 10,
  },
  exoditoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  exoditoCardMarcado: {
    backgroundColor: '#F0FDF4',
    borderColor: '#10B981',
  },
  exoditoInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  avatarContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFF3E0',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FFE0B2',
  },
  avatarContainerMarcado: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  exoditoTextContainer: {
    flex: 1,
  },
  exoditoNombre: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
  },
  exoditoCargo: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
    marginTop: 2,
  },
  bottomActions: {
    position: 'absolute',
    bottom: 85,
    left: 16,
    right: 16,
    flexDirection: 'row',
    gap: 10,
    zIndex: 10,
  },
  btnEnviar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  btnEnviarDisabled: {
    backgroundColor: '#9CA3AF',
    shadowColor: '#9CA3AF',
  },
  btnEnviarText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  btnEliminar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EF4444',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 14,
    gap: 6,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  btnEliminarText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  resumenContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  resumenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  resumenIconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumenTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
  },
  resumenList: {
    gap: 12,
    paddingRight: 4,
  },
  resumenTribuBlock: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 10,
    minWidth: 160,
    maxWidth: 220,
  },
  resumenTribuNombre: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FF8C42',
    marginBottom: 6,
  },
  resumenChip: {
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 8,
    marginBottom: 6,
    gap: 2,
  },
  resumenChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
  resumenChipCargo: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
  },
});
