import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { CreateAccountScreen, SignInScreen } from '@/components/safesphere/auth-screens';
import {
  ActiveJourneyScreen,
  DestinationScreen,
  JourneyCompleteScreen,
  JourneyHistoryScreen,
  JourneyNotificationScreen,
  RoutePreviewScreen,
  TravellerDashboardScreen,
} from '@/components/safesphere/journey-screens';
import { ProfileScreen } from '@/components/safesphere/profile-screen';
import { PersonalInformationScreen } from '@/components/safesphere/personal-information-screen';
import { AppearanceScreen } from '@/components/safesphere/appearance-screen';
import {
  AddContactScreen,
  EmergencyAlertScreen,
  InvitationScreen,
  LiveMonitoringScreen,
  LocationPermissionScreen,
  RouteDeviationScreen,
  SosConfirmScreen,
  SosSentScreen,
  TrustedContactsScreen,
  TrustedDashboardScreen,
} from '@/components/safesphere/safety-screens';
import { HelpSupportScreen, NotificationsScreen } from '@/components/safesphere/settings-screens';
import { goTo, Heading, PrimaryButton, ScreenPage } from '@/components/safesphere/ui';
import { useSafeSphereDemo } from '@/components/safesphere/state';
import { auth } from '@/services/firebase';

export default function ScreenRoute() {
  const params = useLocalSearchParams<{ screen?: string; returnTo?: string }>();
  const screen = Array.isArray(params.screen) ? params.screen[0] : params.screen;
  const returnTo = Array.isArray(params.returnTo) ? params.returnTo[0] : params.returnTo;
  const { user, authReady } = useSafeSphereDemo();
  const authenticated = Boolean(user || auth?.currentUser);
  const isAuthScreen = screen === 'sign-in' || screen === 'create-account';

  useEffect(() => {
    if (authReady && !authenticated && !isAuthScreen) goTo('welcome', true);
  }, [authReady, authenticated, isAuthScreen]);

  if (!authReady || (!authenticated && !isAuthScreen)) {
    return <ScreenPage><Heading title="Restoring your account…" /></ScreenPage>;
  }

  switch (screen) {
    case 'sign-in': return <SignInScreen />;
    case 'create-account': return <CreateAccountScreen />;
    case 'home': return <TravellerDashboardScreen />;
    case 'contacts': return <TrustedContactsScreen />;
    case 'destination': return <DestinationScreen />;
    case 'route-preview': return <RoutePreviewScreen />;
    case 'active-journey': return <ActiveJourneyScreen />;
    case 'sos': return <SosConfirmScreen returnTo={returnTo} />;
    case 'journey-complete': return <JourneyCompleteScreen />;
    case 'trusted-dashboard': return <TrustedDashboardScreen />;
    case 'live-monitoring': return <LiveMonitoringScreen />;
    case 'emergency-alert': return <EmergencyAlertScreen />;
    case 'history': return <JourneyHistoryScreen />;
    case 'profile': return <ProfileScreen />;
    case 'personal-information': return <PersonalInformationScreen />;
    case 'themes': return <AppearanceScreen />;
    case 'journey-notification': return <JourneyNotificationScreen />;
    case 'add-contact': return <AddContactScreen />;
    case 'invitation': return <InvitationScreen />;
    case 'location-permission': return <LocationPermissionScreen returnTo={returnTo} />;
    case 'sos-sent': return <SosSentScreen returnTo={returnTo} />;
    case 'route-alert': return <RouteDeviationScreen />;
    case 'notifications': return <NotificationsScreen />;
    case 'help-support': return <HelpSupportScreen />;
    default: return <UnknownScreen />;
  }
}

function UnknownScreen() {
  return (
    <ScreenPage>
      <Heading title="This screen isn’t available." />
      <PrimaryButton label="Go to SafeSphere home" onPress={() => goTo('home', true)} />
    </ScreenPage>
  );
}

