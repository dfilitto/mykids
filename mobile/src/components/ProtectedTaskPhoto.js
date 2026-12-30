import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { api } from '../services/api';
import { COLORS } from '../theme/theme';

const DEFAULT_PLACEHOLDER = require('../../assets/photo-cleared-placeholder.png');

/**
 * Exibe a foto autenticada da execucao enquanto ela estiver armazenada no servidor.
 * Apos a validacao pelo responsavel ou apos 15 dias (exclusao automatica),
 * exibe a imagem padrao embutida no proprio app com aviso de privacidade.
 */
export function ProtectedTaskPhoto({ executionId, photoStatus, height = 210 }) {
  const [loading, setLoading] = useState(photoStatus === 'stored');
  const [dataUri, setDataUri] = useState(null);
  const [resolvedStatus, setResolvedStatus] = useState(photoStatus || 'none');

  useEffect(() => {
    let active = true;

    if (!executionId || photoStatus !== 'stored') {
      setLoading(false);
      setDataUri(null);
      setResolvedStatus(photoStatus || 'none');
      return;
    }

    setLoading(true);
    api
      .fetchExecutionPhoto(executionId)
      .then((res) => {
        if (!active) return;
        if (!res.removed && res.dataUri) {
          setDataUri(res.dataUri);
          setResolvedStatus('stored');
        } else {
          setDataUri(null);
          setResolvedStatus(res.photoStatus || 'deleted_on_review');
        }
      })
      .catch(() => {
        if (!active) return;
        setDataUri(null);
        setResolvedStatus('deleted_on_review');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [executionId, photoStatus]);

  if (loading) {
    return (
      <View style={[styles.box, { height }]}>
        <ActivityIndicator color={COLORS.parentPrimary} />
        <Text style={styles.caption}>Carregando foto da missão...</Text>
      </View>
    );
  }

  if (dataUri) {
    return (
      <View style={[styles.imageWrap, { height }]}>
        <Image source={{ uri: dataUri }} style={styles.image} resizeMode="cover" />
      </View>
    );
  }

  const reasonText =
    resolvedStatus === 'deleted_expired'
      ? 'Foto removida automaticamente após 15 dias.'
      : resolvedStatus === 'deleted_on_review'
        ? 'Foto removida do servidor após a validação.'
        : 'Missão registrada sem foto ativa no servidor.';

  return (
    <View style={[styles.placeholderWrap, { height }]}>
      <Image source={DEFAULT_PLACEHOLDER} style={styles.placeholderImg} resizeMode="contain" />
      <Text style={styles.placeholderTitle}>Imagem padrão do MyKids</Text>
      <Text style={styles.placeholderSub}>{reasonText}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  caption: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  imageWrap: {
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholderWrap: {
    borderRadius: 14,
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  placeholderImg: {
    width: 96,
    height: 76,
    marginBottom: 8,
  },
  placeholderTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.parentPrimaryDark,
  },
  placeholderSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
});
