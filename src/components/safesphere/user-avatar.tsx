import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useSafeSphereDemo } from './state';

type UserAvatarProps = {
  name: string;
  photoUri?: string | null;
  size?: number;
};

export function UserAvatar({ name, photoUri, size = 44 }: UserAvatarProps) {
  const { palette } = useSafeSphereDemo();
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const initials = name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('') || '?';
  const showImage = Boolean(photoUri) && failedUri !== photoUri;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${name || 'User'} profile picture`}
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: palette.paleTeal,
        },
      ]}>
      {showImage && photoUri ? (
        <Image
          source={{ uri: photoUri }}
          style={styles.image}
          contentFit="cover"
          onError={() => setFailedUri(photoUri)}
          accessibilityElementsHidden
        />
      ) : (
        <Text style={[styles.initials, { color: palette.teal, fontSize: Math.max(12, size * 0.34) }]}>
          {initials}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  initials: {
    fontWeight: '700',
  },
});
