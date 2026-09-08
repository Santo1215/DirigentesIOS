import React, { useState, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, Platform } from 'react-native';
import { Calendar, LocaleConfig } from 'react-native-calendars';

export default function FechaPicker({ fechaObj, onFechaChange }) {
  const [modalVisible, setModalVisible] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);

  const fechaString = fechaObj instanceof Date && !isNaN(fechaObj)
    ? fechaObj.toISOString().split('T')[0]
    : new Date().toISOString().split('T')[0];

  const handleDayPress = (day) => {
    try {
      onFechaChange(new Date(day.dateString + 'T12:00:00'));
      setModalVisible(false);
    } catch (err) {
      setError('Error al seleccionar fecha');
    }
  };

  const handleWebDateChange = (e) => {
    if (e.target.value) {
      onFechaChange(new Date(e.target.value + 'T12:00:00'));
    }
  };

  const openWebDatePicker = () => {
    if (inputRef.current) {
      inputRef.current.showPicker?.();
      inputRef.current.click?.();
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Fecha:</Text>

      {Platform.OS === 'web' && (
        <View style={styles.webDateContainer}>
          <TouchableOpacity
            style={styles.inputTouchable}
            onPress={openWebDatePicker}
          >
            <Text style={styles.inputText}>
              {fechaString}
            </Text>
          </TouchableOpacity>
          <input
            ref={inputRef}
            type="date"
            value={fechaString}
            onChange={handleWebDateChange}
            style={styles.webInput}
          />
        </View>
      )}

      {Platform.OS !== 'web' && (
        <>
          <TouchableOpacity
            style={styles.inputTouchable}
            onPress={() => {
              setError(null);
              setModalVisible(true);
            }}
          >
            <Text style={styles.inputText}>
              {fechaString}
            </Text>
          </TouchableOpacity>

          <Modal visible={modalVisible} transparent animationType="fade">
            <View style={styles.modalOverlay}>
              <View style={styles.calendarModalContent}>
                <Text style={styles.modalTitle}>Selecciona una fecha</Text>

                {error && (
                  <Text style={styles.errorText}>{error}</Text>
                )}

                <Calendar
                  current={fechaString}
                  onDayPress={handleDayPress}
                  markedDates={{
                    [fechaString]: { selected: true, selectedColor: '#FFA726' }
                  }}
                  theme={{
                    selectedDayBackgroundColor: '#FFA726',
                    todayTextColor: '#FFA726',
                    arrowColor: '#FFA726',
                  }}
                />

                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.closeButtonText}>Cancelar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 15,
  },
  label: {
    color: '#555',
    marginBottom: 5,
    fontWeight: '500',
  },
  webDateContainer: {
    position: 'relative',
  },
  webInput: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    opacity: 0,
    cursor: 'pointer',
  },
  inputTouchable: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#fafafa',
    justifyContent: 'center',
  },
  inputText: {
    color: '#333',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  calendarModalContent: {
    width: '90%',
    maxWidth: 350,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 15,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
    color: '#333',
  },
  errorText: {
    color: 'red',
    textAlign: 'center',
    marginBottom: 10,
  },
  closeButton: {
    marginTop: 15,
    backgroundColor: '#e0e0e0',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#333',
    fontWeight: 'bold',
  },
});
