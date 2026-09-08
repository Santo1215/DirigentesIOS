import { useEffect, useState, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BottomNav from '../components/navbar';
import SectionTitle from '../components/TituloSeccion';
import WaveBackground from '../components/WaveBackground';
import { UserContext } from '../context/UserContext';
import { API_URL } from '../api';

const CARGOS_ORDEN = ['Jefe', 'Subjefe', 'Líder'];

export default function Sinai({ navigation }) {
  const { user } = useContext(UserContext);
  const [exoditos, setExoditos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(null);

  useEffect(() => {
    AsyncStorage.getItem('token').then(setToken);
  }, []);

  useEffect(() => {
    if (!token) return;
    cargarDatos();
  }, [token]);

  const cargarDatos = async () => {
    try {
      const res = await fetch(`${API_URL}/exoditos/sinai`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setExoditos(Array.isArray(data) ? data : []);
      } else {
        setExoditos([]);
      }
    } catch (err) {
      console.error('Error cargando Sinai:', err);
      setExoditos([]);
    } finally {
      setLoading(false);
    }
  };

  const agrupadosPorTribu = exoditos.reduce((acc, item) => {
    const tribu = item.tribu || 'Sin tribu';
    if (!acc[tribu]) acc[tribu] = [];
    acc[tribu].push(item);
    return acc;
  }, {});

  const tribusOrdenadas = Object.keys(agrupadosPorTribu).sort();

  const ordenarCargos = (lista) => {
    return lista.sort((a, b) => {
      const idxA = CARGOS_ORDEN.indexOf(a.cargo);
      const idxB = CARGOS_ORDEN.indexOf(b.cargo);
      const pesoA = idxA === -1 ? CARGOS_ORDEN.length : idxA;
      const pesoB = idxB === -1 ? CARGOS_ORDEN.length : idxB;
      return pesoA - pesoB;
    });
  };

  const renderExodito = (item) => (
    <View key={item.id_exodito} style={styles.exoditoCard}>
      <View style={styles.exoditoInfo}>
        <View style={styles.avatarContainer}>
          <Ionicons name="person" size={22} color="#FF8C42" />
        </View>
        <View style={styles.exoditoTextContainer}>
          <Text style={styles.exoditoNombre}>
            {item.nombre} {item.apellido}
          </Text>
          <Text style={styles.exoditoCargo}>{item.cargo}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <SectionTitle title="Sinaí" />

      {loading ? (
        <View style={styles.centerContainer}>
          <Text style={styles.loadingText}>Cargando...</Text>
        </View>
      ) : tribusOrdenadas.length === 0 ? (
        <View style={styles.centerContainer}>
          <Ionicons name="people-circle-outline" size={64} color="#FFD5B0" />
          <Text style={styles.emptyTitle}>No hay jefatura registrada</Text>
          <Text style={styles.emptySubtitle}>
            No hay exoditos con cargo Jefe, Subjefe o Líder.
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {tribusOrdenadas.map((tribu) => (
            <View key={tribu} style={styles.tribuBlock}>
              <View style={styles.tribuHeader}>
                <View style={styles.tribuIconContainer}>
                  <Ionicons name="people" size={18} color="#fff" />
                </View>
                <Text style={styles.tribuNombre}>{tribu}</Text>
              </View>
              <View style={styles.tribuContent}>
                {ordenarCargos(agrupadosPorTribu[tribu]).map(renderExodito)}
              </View>
            </View>
          ))}
        </ScrollView>
      )}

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
    paddingBottom: 130,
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
    backgroundColor: '#FF8C42',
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
    color: '#fff',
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
});
