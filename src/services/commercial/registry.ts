import { SaveEnvelope } from '../storage';
import {
  AdPlacementId,
  CloudSyncAdapter,
  IapAdapter,
  IapProductDefinition,
  IapPurchaseResult,
  RewardedAdAdapter,
  RewardedAdResult,
} from './types';

/**
 * Default local-only adapters used until external commercial providers
 * (backend cloud sync, ad mediation SDK + SSV, or store billing + server receipt validation)
 * are configured for production distribution. Never grants fake rewards or fake purchases.
 */
class LocalOnlyCloudSyncAdapter implements CloudSyncAdapter {
  readonly providerName = 'Local Storage (Offline-First)';
  readonly isConfigured = Boolean(import.meta.env.VITE_CLOUD_SYNC_PROVIDER);
  readonly requiredConfigKeys = ['VITE_CLOUD_SYNC_PROVIDER', 'Server Auth & Cloud DB'] as const;

  getStatus() {
    return this.isConfigured ? ('configured' as const) : ('local-only' as const);
  }

  async pushSnapshot(_envelope: SaveEnvelope): Promise<{ ok: boolean; reason?: string }> {
    return {
      ok: false,
      reason: 'Cloud synchronization requires configuring an authenticated cloud backend.',
    };
  }

  async pullSnapshot(): Promise<{ ok: boolean; envelope?: SaveEnvelope; reason?: string }> {
    return {
      ok: false,
      reason: 'Cloud synchronization requires configuring an authenticated cloud backend.',
    };
  }
}

class DisabledRewardedAdAdapter implements RewardedAdAdapter {
  readonly providerName = 'Not Configured';
  readonly isConfigured = Boolean(import.meta.env.VITE_AD_NETWORK_APP_ID);
  readonly requiredConfigKeys = [
    'VITE_AD_NETWORK_APP_ID',
    'Server-Side Verification (SSV) Endpoint',
  ] as const;

  isPlacementReady(_placement: AdPlacementId): boolean {
    return false;
  }

  async requestRewardedAd(placement: AdPlacementId): Promise<RewardedAdResult> {
    return {
      status: 'unavailable',
      placement,
      reason: 'Rewarded ads are disabled until an approved ad SDK and SSV endpoint are configured.',
    };
  }
}

class DisabledIapAdapter implements IapAdapter {
  readonly providerName = 'Not Configured (Virtual Currency Only)';
  readonly isConfigured = Boolean(import.meta.env.VITE_IAP_PROVIDER);
  readonly requiredConfigKeys = [
    'VITE_IAP_PROVIDER',
    'Store Billing / Payment Gateway + Server Receipt Verification',
  ] as const;

  async listAvailableProducts(): Promise<IapProductDefinition[]> {
    return [];
  }

  async purchaseSku(sku: string): Promise<IapPurchaseResult> {
    return {
      status: 'unavailable',
      sku,
      reason: 'In-app purchases are disabled in this build; virtual currency only.',
    };
  }

  async restorePurchases(): Promise<{ ok: boolean; restoredSkus: string[]; reason?: string }> {
    return {
      ok: false,
      restoredSkus: [],
      reason: 'In-app purchase restoration requires store billing configuration.',
    };
  }
}

export const commercialServices = {
  cloudSync: new LocalOnlyCloudSyncAdapter(),
  rewardedAds: new DisabledRewardedAdAdapter(),
  iap: new DisabledIapAdapter(),
};
