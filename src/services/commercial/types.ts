import { SaveEnvelope } from '../storage';

export type CommercialFeatureStatus = 'local-only' | 'configured' | 'error';

export interface CloudSyncAdapter {
  readonly providerName: string;
  readonly isConfigured: boolean;
  readonly requiredConfigKeys: readonly string[];
  getStatus(): CommercialFeatureStatus;
  pushSnapshot(envelope: SaveEnvelope): Promise<{ ok: boolean; reason?: string }>;
  pullSnapshot(): Promise<{ ok: boolean; envelope?: SaveEnvelope; reason?: string }>;
}

export type AdPlacementId = 'double_vault_payout' | 'instant_construction_boost';

export interface RewardedAdResult {
  status: 'unavailable' | 'rewarded' | 'dismissed' | 'error';
  placement: AdPlacementId;
  reason?: string;
}

export interface RewardedAdAdapter {
  readonly providerName: string;
  readonly isConfigured: boolean;
  readonly requiredConfigKeys: readonly string[];
  isPlacementReady(placement: AdPlacementId): boolean;
  requestRewardedAd(placement: AdPlacementId): Promise<RewardedAdResult>;
}

export interface IapProductDefinition {
  sku: string;
  title: string;
  description: string;
  formattedPrice?: string;
}

export interface IapPurchaseResult {
  status: 'unavailable' | 'purchased' | 'cancelled' | 'error';
  sku: string;
  reason?: string;
}

export interface IapAdapter {
  readonly providerName: string;
  readonly isConfigured: boolean;
  readonly requiredConfigKeys: readonly string[];
  listAvailableProducts(): Promise<IapProductDefinition[]>;
  purchaseSku(sku: string): Promise<IapPurchaseResult>;
  restorePurchases(): Promise<{ ok: boolean; restoredSkus: string[]; reason?: string }>;
}
