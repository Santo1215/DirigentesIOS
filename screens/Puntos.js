import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useEffect, useState, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import TribuCard from '../components/TribuCard';
import BottomNav from '../components/navbar';
import { API_URL } from '../api';
import WaveBackground from '../components/WaveBackground';
import { UserContext } from '../context/UserContext';
import ModalPuntos from '../components/ModalPuntos';
import ModalGestionSugerencias from '../components/ModalGestionSugerencias';
import SectionTitle from '../components/TituloSeccion';

export default function Puntos({ navigation }) {
  const { user } = useContext(UserContext);
  const [tribus, setTribus] = useState([]);
  const [cantidad, setCantidad] = useState(5);
  const [modalPuntosVisible, setModalPuntosVisible] = useState(false);
  const [modalGestionVisible, setModalGestionVisible] = useState(false);
  const [sugerenciaActiva, setSugerenciaActiva] = useState(null);
  const [sugerenciaUltima, setSugerenciaUltima] = useState(null);
  
  if (!user) return null;
  const { rol, comite, id_dirigente } = user.dirigente;
  const canEdit = comite === 'Puntos';
  

  const sumarPuntos = async (idTribu) => {
    const puntosFinales = await actualizarPuntosBD(idTribu, cantidad);
    if (puntosFinales === null) return;
    setTribus(prev =>
      prev.map(t =>
        t.id_tribu === idTribu
          ? { ...t, puntos: puntosFinales }
          : t
      )
    );
  };


  const restarPuntos = async (idTribu) => {
    const puntosFinales = await actualizarPuntosBD(idTribu, -cantidad);
    if (puntosFinales === null) return;
    setTribus(prev =>
      prev.map(t =>
        t.id_tribu === idTribu
          ? { ...t, puntos: Math.max(0, t.puntos - cantidad) }
          : t
      )
    );
  };


  useEffect(() => {
    cargarTribus();
    if (!canEdit && id_dirigente) {
      cargarSugerenciasUsuario();
    }
  }, [id_dirigente]);

  const cargarSugerenciasUsuario = async () => {
    try {
      const res = await fetch(`${API_URL}/sugerencias-puntos/usuario/${id_dirigente}`);
      if (res.ok) {
        const sugerencias = await res.json();
        const pendiente = sugerencias.find(s => s.estado === 'Pendiente');
        if (pendiente) {
          setSugerenciaActiva(pendiente);
        } else {
          setSugerenciaActiva(null);
          const procesada = sugerencias.find(s => s.estado === 'Aprobada' || s.estado === 'Rechazada');
          if (procesada && !procesada.notificada) {
            setSugerenciaUltima(procesada);
          }
        }
      }
    } catch (e) {
      console.error('Error cargando sugerencias de usuario:', e);
    }
  };

  const cargarTribus = async () => {
    const res = await fetch(`${API_URL}/tribus`);
    const data = await res.json();
    setTribus(data);
  };
  const actualizarPuntosBD = async (idTribu, puntos) => {
    try {
      const token = await AsyncStorage.getItem('token');
      const res = await fetch(`${API_URL}/tribu/puntos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          id_tribu: idTribu,
          puntos,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || data.message || 'Error al actualizar puntos');
        return null;
      }

      return data.puntos;
    } catch (error) {
      console.error(error);
      alert('Error de conexión');
      return null;
    }
  };


  return (
    <View style={styles.container}>
      <WaveBackground />
      <SectionTitle title="Puntos" showBackButton={true} onBackPress={() => navigation.goBack()} />
      

      {/* Selector cantidad - solo comité Puntos */}
      {canEdit && (
        <View style={styles.selector}>
          <TouchableOpacity onPress={() => setCantidad(Math.max(1, cantidad - 1))}>
            <Text style={styles.selectorBtn}>−</Text>
          </TouchableOpacity>

          <Text style={styles.selectorText}>{cantidad}</Text>

          <TouchableOpacity onPress={() => setCantidad(cantidad + 1)}>
            <Text style={styles.selectorBtn}>+</Text>
          </TouchableOpacity>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.grid}>
        {tribus.map((tribu) => (
          <TribuCard
            key={tribu.id_tribu}
            tribu={tribu}
            onSumar={canEdit ? () => sumarPuntos(tribu.id_tribu) : null}
            onRestar={canEdit ? () => restarPuntos(tribu.id_tribu) : null}
          />
        ))}
      </ScrollView>
      {comite != 'Puntos' && (
        <View style={styles.contenedorsugerir}>
          {sugerenciaActiva ? (
            <TouchableOpacity onPress={() => Alert.alert('Sugerencia en Proceso', 'Ya tienes una sugerencia pendiente. Por favor espera a que sea evaluada por el comité.')}>
              <Text style={[styles.sugerir, { backgroundColor: '#FFA726' }]}>Sugerencia Pendiente</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={() => {
              if (sugerenciaUltima) {
                Alert.alert(
                  `Sugerencia ${sugerenciaUltima.estado}`,
                  `Tu última sugerencia fue ${sugerenciaUltima.estado}. ${sugerenciaUltima.justificacion ? '\nComité: ' + sugerenciaUltima.justificacion : ''}`,
                  [
                    { text: 'Entendido', onPress: () => {
                        setSugerenciaUltima(null); 
                        setModalPuntosVisible(true);
                      }
                    }
                  ]
                );
              } else {
                setModalPuntosVisible(true);
              }
            }}>
              <Text style={styles.sugerir}>Sugerir Puntos</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {comite === 'Puntos' && (
        <View style={styles.contenedorsugerir}>
          <TouchableOpacity onPress={() => setModalGestionVisible(true)}>
            <Text style={styles.sugerir}>Gestionar Sugerencias</Text>
          </TouchableOpacity>
        </View>
      )}

        <ModalPuntos 
        visible={modalPuntosVisible} 
        onClose={() => setModalPuntosVisible(false)} 
        tribus={tribus}
        onSuccess={() => { setModalPuntosVisible(false); cargarSugerenciasUsuario(); }}
      />  
      
      {modalGestionVisible && (
        <ModalGestionSugerencias
          visible={modalGestionVisible}
          onClose={() => setModalGestionVisible(false)}
          onUpdate={cargarTribus}
        />
      )}
      <BottomNav navigation={navigation} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  
  selector: {
    flexDirection: 'row',
    alignSelf: 'center',
    backgroundColor: '#ddd',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 6,
    alignItems: 'center',
    marginBottom: 10,
  },
  selectorBtn: {
    fontSize: 20,
    fontWeight: 'bold',
    marginHorizontal: 10,
  },
  selectorText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  grid: {
    padding: 20,
    paddingBottom: 100,
  },
  contenedorsugerir: {
    flexDirection: 'row',
    alignSelf: 'center',
    marginTop:2,
    marginBottom: 2,
  },
  sugerir: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginHorizontal: 20,
    backgroundColor: '#22335D',
    padding: 10,
    paddingHorizontal: 30,
    borderRadius: 50,
  },
});
