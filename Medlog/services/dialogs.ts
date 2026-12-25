import { Alert, Platform } from 'react-native';

export type Dialog = {
  title: string;
  message?: string;
  /** Without a confirm label the dialog only informs. */
  confirm?: string;
  destructive?: boolean;
  close: (confirmed: boolean) => void;
};

// Alert does nothing in a browser, so there DialogHost shows the same dialogs.
let host: ((dialog: Dialog) => void) | null = null;
export const setDialogHost = (show: typeof host) => { host = show; };

export function showMessage(title: string, message?: string) {
  if (Platform.OS === 'web') host?.({ title, message, close: () => {} });
  else Alert.alert(title, message);
}

export function askToConfirm(options: { title: string; message: string; confirm: string; destructive?: boolean }): Promise<boolean> {
  return new Promise((resolve) => {
    if (Platform.OS === 'web') {
      if (host) host({ ...options, close: resolve });
      else resolve(false);
      return;
    }
    Alert.alert(options.title, options.message, [
      { text: 'إلغاء', style: 'cancel', onPress: () => resolve(false) },
      { text: options.confirm, style: options.destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) });
  });
}
