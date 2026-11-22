import { View, Text, TouchableOpacity, StyleSheet, FlatList, ActivityIndicator, Image, Dimensions, Platform } from 'react-native';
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
        <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <WaveBackground style={{ pointerEvents: 'none' }} />
      <SectionTitle title="Dirigentes" showBackButton={true} onBackPress={() => navigation.goBack()} />

      {errorCarga ? (
        <Text style={styles.errorText}>{errorCarga}</Text>
      ) : null}

      <View style={styles.contentArea}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#D97706" />
          </View>
        ) : (
          <FlatList
            data={dirigentes}
            keyExtractor={(item) => item.id_dirigente.toString()}
            renderItem={renderItem}
            showsVerticalScrollIndicator={false}
            style={styles.flatList}
            contentContainerStyle={styles.flatListContent}
          />
        )}

        {/* Botones de acción fijos en la parte inferior */}
        <View style={styles.bottomActions}>
          <TouchableOpacity 
            style={styles.btnAgregar} 
            onPress={() => navigation.navigate('CrearDiri')}
            activeOpacity={0.85}
          >
            <Ionicons name="person-add-outline" size={15} color="#1E293B" />
            <Text style={styles.btnTextDark}>Agregar Dirigente</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.btnGestionar} 
            onPress={() => setAsistenciaModalVisible(true)}
            activeOpacity={0.85}
          >
            <Ionicons name="calendar-outline" size={15} color="#B45309" />
            <Text style={styles.btnTextOrange}>Gestionar Asistencia</Text>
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
    height: Platform.OS === 'web' ? '100vh' : '100%',
    maxHeight: Platform.OS === 'web' ? '100vh' : '100%',
    backgroundColor: '#F8FAFC',
    paddingTop: isMobile ? 20 : 30,
    zIndex: 1,
    overflow: 'hidden',
    ...(Platform.OS === 'web' ? {
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      overscrollBehavior: 'none',
      touchAction: 'none',
    } : {}),
  },
  contentArea: {
    flex: 1,
    width: '100%',
    paddingHorizontal: isMobile ? 16 : 24,
    overflow: 'hidden',
    alignSelf: 'center',
    maxWidth: 600,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flatList: {
    flex: 1,
    width: '100%',
    ...(Platform.OS === 'web' ? {
      touchAction: 'pan-y',
      overscrollBehavior: 'contain',
    } : {}),
  },
  flatListContent: {
    paddingBottom: 12,
    paddingTop: 4,
  },
  itemCard: {
    backgroundColor: '#FFFFFF',
    padding: isMobile ? 12 : 14,
    borderRadius: 16,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    width: '100%',
  },
  itemIconWrapper: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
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
  bottomActions: {
    paddingTop: 8,
    paddingBottom: 8,
    gap: 8,
    width: '100%',
    alignItems: 'center',
    backgroundColor: 'transparent',
    ...(Platform.OS === 'web' ? {
      touchAction: 'none',
    } : {}),
  },
  btnAgregar: {
    width: '100%',
    backgroundColor: '#F1F5F9',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  btnGestionar: {
    width: '100%',
    backgroundColor: '#FEF3C7',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#FCD34D',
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
  errorText: {
    color: '#EF4444',
    fontSize: 13,
    marginHorizontal: 20,
    marginBottom: 8,
    textAlign: 'center',
    fontWeight: '500',
  },
});
