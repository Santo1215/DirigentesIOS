import { View, Text, TouchableOpacity, StyleSheet, FlatList, ActivityIndicator, Image, Dimensions } from 'react-native';
import BottomNav from '../components/navbar';
import { useContext, useEffect, useState } from 'react';
import { UserContext } from '../context/UserContext';
import { API_URL } from '../api';
import DirigenteModal from '../components/DirigenteModal';
import SectionTitle from '../components/TituloSeccion';
import WaveBackground from '../components/WaveBackground';
import QrScannerModal from '../components/QrScannerModal';
import CodigoManualModal from '../components/CodigoManualModal';
import AsistenciaDirisModal from '../components/AsistenciaDirisModal';
import { Ionicons } from '@expo/vector-icons';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const isMobile = SCREEN_WIDTH < 768;
const isTablet = SCREEN_WIDTH >= 768 && SCREEN_WIDTH < 1024;

export default function Diris({ navigation }) {
  const { user } = useContext(UserContext);
  const [dirigentes, setDirigentes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDirigente, setSelectedDirigente] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [qrVisible, setQrVisible] = useState(false);
  const [codigoVisible, setCodigoVisible] = useState(false);
  const [asistenciaModalVisible, setAsistenciaModalVisible] = useState(false);
  const [errorCarga, setErrorCarga] = useState('');

  useEffect(() => {
    cargarDirigentes();
  }, []);

  const cargarDirigentes = async () => {
    try {
      const res = await fetch(`${API_URL}/dirigentes`);
      const data = await res.json();
      if (!res.ok) throw new Error('Error al cargar');
      setDirigentes(data);
    } catch (error) {
      console.error(error);
      setErrorCarga('No se pudieron cargar los dirigentes');
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item }) => {
    const nombreCompleto = item.segundo_nombre 
      ? `${item.nombre} ${item.segundo_nombre} ${item.apellido}`
      : `${item.nombre} ${item.apellido}`;

    return (
      <TouchableOpacity
        style={styles.itemCard}
        onPress={() => {
          setSelectedDirigente(item);
          setModalVisible(true);
        }}
        activeOpacity={0.85}
      >
        {/* Contenedor de la foto o icono por defecto */}
        <View style={styles.itemIconWrapper}>
          {item.foto ? (
            <Image source={{ uri: item.foto }} style={styles.avatarImage} />
          ) : (
            <Ionicons name="person-outline" size={20} color="#D97706" />
          )}
        </View>

        <View style={styles.itemTextContainer}>
          <Text style={styles.nombre}>{nombreCompleto}</Text>
          <Text style={styles.rol}>{item.rol}</Text>
          {item.comite ? <Text style={styles.rol}>{item.comite}</Text> : null}
          {item.curso ? <Text style={styles.curso}>{item.curso}</Text> : null}
        </View>
        <Ionicons name="chevron-forward" size={isMobile ? 16 : 18} color="#94A3B8" />
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <WaveBackground style={{ pointerEvents: 'none' }} />
      <SectionTitle title='Dirigentes' />

      {errorCarga ? (
        <Text style={styles.errorText}>{errorCarga}</Text>
      ) : null}

      <View style={[styles.listContainer, { padding: isMobile ? 12 : 20 }]}>
        {loading ? (
          <View style={{ paddingVertical: 40, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator size="large" color="#D97706" />
          </View>
        ) : (
          <FlatList
            data={dirigentes}
            keyExtractor={(item) => item.id_dirigente.toString()}
            renderItem={renderItem}
            showsVerticalScrollIndicator={false}
            style={{ flex: 1, width: '100%' }}
            contentContainerStyle={{ paddingBottom: isMobile ? 100 : 120 }}
          />
        )}

        <View style={[styles.actionsRow, { flexDirection: isMobile ? 'column' : 'row', gap: isMobile ? 8 : 12 }]}>
          <TouchableOpacity 
            style={[styles['btn agregar'], { flex: isMobile ? 0 : 1, maxWidth: isMobile ? '100%' : 380, marginHorizontal: isMobile ? 0 : 4 }]} 
            onPress={() => navigation.navigate('CrearDiri')}
            activeOpacity={0.85}
          >
            <Ionicons name="person-add-outline" size={isMobile ? 14 : 16} color="#1E293B" />
            <Text style={[styles.btnTextDark, { fontSize: isMobile ? 12 : 13 }]}> Agregar Dirigente</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.actionsRow, { flexDirection: isMobile ? 'column' : 'row', gap: isMobile ? 8 : 12 }]}>
          <TouchableOpacity 
            style={[styles.btnAbrirModal, { flex: isMobile ? 0 : 1, maxWidth: isMobile ? '100%' : 380, marginHorizontal: isMobile ? 0 : 4 }]} 
            onPress={() => setAsistenciaModalVisible(true)}
            activeOpacity={0.85}
          >
            <Ionicons name="calendar-outline" size={isMobile ? 14 : 16} color="#B45309" />
            <Text style={[styles.btnTextOrange, { fontSize: isMobile ? 12 : 13 }]}>Gestionar Asistencia</Text>
          </TouchableOpacity>
        </View>
      </View>

      <DirigenteModal 
        visible={modalVisible} 
        dirigente={selectedDirigente}
        onClose={() => setModalVisible(false)} 
        onSaved={cargarDirigentes} 
      />

      <AsistenciaDirisModal
        visible={asistenciaModalVisible}
        onClose={() => setAsistenciaModalVisible(false)}
        onOpenQr={() => setQrVisible(true)}
        onOpenCodigo={() => setCodigoVisible(true)}
        onGoToAsistenciaDiris={() => navigation.navigate('AsistenciaDiris')}
      />

      <QrScannerModal visible={qrVisible} onClose={() => setQrVisible(false)} user={user} />
      <CodigoManualModal visible={codigoVisible} onClose={() => setCodigoVisible(false)} user={user} />
      
      <BottomNav user={user} navigation={navigation} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    paddingTop: isMobile ? 20 : 30,
    zIndex: 1,
  },
  card: {
    margin: isMobile ? 16 : 20,
    padding: isMobile ? 16 : 20,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  title: {
    fontSize: isMobile ? 14 : 16,
    fontWeight: '700',
    marginBottom: 16,
    color: '#1E293B',
    textAlign: 'center',
  },
  btnAbrirModal: {
    flex: isMobile ? 0 : 1,
    maxWidth: isMobile ? '100%' : 380,
    backgroundColor: '#FEF3C7',
    paddingVertical: isMobile ? 12 : 10,
    paddingHorizontal: isMobile ? 16 : 12,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  actionsRow: {
    flexDirection: isMobile ? 'column' : 'row',
    gap: isMobile ? 8 : 1,
    marginTop: 6,
    marginBottom: 6,
  },
  'btn agregar': {
    flex: isMobile ? 0 : 1,
    maxWidth: isMobile ? '100%' : 380,
    backgroundColor: '#F1F5F9',
    paddingVertical: isMobile ? 12 : 10,
    paddingHorizontal: isMobile ? 16 : 12,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  btnTextDark: {
    textAlign: 'center',
    color: '#1E293B',
    fontWeight: '700',
    fontSize: isMobile ? 12 : 13,
  },
  btnTextOrange: {
    textAlign: 'center',
    color: '#B45309',
    fontWeight: '700',
    fontSize: isMobile ? 12 : 13,
  },
  listContainer: {
    marginHorizontal: isMobile ? 12 : 20,
    marginTop: 5,
    flex: 1,
    width: '100%',
  },
  itemCard: {
    backgroundColor: '#FFFFFF',
    padding: isMobile ? 12 : 14,
    borderRadius: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
    maxWidth: isMobile ? '100%' : 395,
  },
  itemIconWrapper: {
    width: isMobile ? 36 : 40,
    height: isMobile ? 36 : 40,
    borderRadius: 10,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: isMobile ? 12 : 14,
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  itemTextContainer: {
    flex: 1,
  },
  nombre: {
    fontWeight: '700',
    fontSize: isMobile ? 14 : 15,
    color: '#1E293B',
    marginBottom: 2,
  },
  rol: {
    fontSize: isMobile ? 12 : 13,
    color: '#64748B',
    fontWeight: '400',
  },
  curso: {
    fontSize: isMobile ? 11 : 12,
    color: '#D97706',
    fontWeight: '600',
    marginTop: 2,
  },
  errorText: {
    color: '#EF4444',
    fontSize: isMobile ? 12 : 13,
    marginHorizontal: isMobile ? 12 : 20,
    marginBottom: 8,
    textAlign: 'center',
    fontWeight: '500',
  },
});