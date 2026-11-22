import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useContext } from 'react';
import { UserContext } from '../context/UserContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function BottomNav({ navigation }) {
  const { user } = useContext(UserContext);
  const insets = useSafeAreaInsets();

  if (!user) return null;
  const { rol, comite, curso } = user.dirigente;

  const esNombrado = rol == "Nombrado" || rol == "Coordinación";
  return (
    
    <View style={[styles.navbar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      
      <NavItem icon="home" label="Inicio" onPress={() => navigation.navigate('Home')} />
      
      {rol !== 'Asesoría' && (
        <NavItem icon="flag" label="Tribu" onPress={() => navigation.navigate('Tribu')} />
      )}
        {/* SOLO NOMBRADOS */}
      {esNombrado && curso == 'Sinaí' && (
        <NavItem icon="ribbon" label="Sinaí" onPress={() => navigation.navigate('Sinai')} />
      )}
      {/* SOLO COMITÉ ASISTENCIA */}
      {comite === 'Asistencia' && (
        <NavItem icon="bookmark" label="Asistencia" onPress={() => navigation.navigate('AsistenciaMenu')} />
      )}
      {rol !== 'Asesoría' && (
        <NavItem icon="wallet" label="Multas" onPress={() => navigation.navigate('Multas')} />
      )}
      {/* SOLO COORDINACIÓN*/}
      {rol === 'Coordinación' && (
        <NavItem icon="key" label="Coordinación" onPress={() => navigation.navigate('Coordinacion')} />
      )}

      <NavItem icon="menu" label="Menú" onPress={() => navigation.navigate('Menu')} />

    </View>
  );
}

function NavItem({ icon, label, onPress }) {
  return (
    <TouchableOpacity style={styles.item} onPress={onPress}>
      <Ionicons name={icon} size={24} color="#000" />
      <Text style={styles.label}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  navbar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 12,
    paddingHorizontal: 8,
    backgroundColor: '#FFA24C',
  },
  item: {
    alignItems: 'center',
    paddingBottom: 4,
  },
  label: {
    fontSize: 12,
  },
});