/**
 * Randoran Monetization SDK (TypeScript Version)
 * Copy this file to your external project to enable monetization.
 */

export class RandoranSDK {
    private baseUrl: string;
    private apiSecret: string;
    private appId: string;

    constructor(baseUrl: string = 'https://randoran.com', apiSecret: string, appId: string) {
        this.baseUrl = baseUrl;
        this.apiSecret = apiSecret;
        this.appId = appId;
    }

    /**
     * Check user credits and Pro status
     */
    async getUserStatus(userId: string) {
        const res = await fetch(`${this.baseUrl}/api/v1/user/status?userId=${userId}`, {
            headers: { 
                'x-api-secret': this.apiSecret,
                'x-app-id': this.appId
            }
        });
        if (!res.ok) throw new Error('Randoran API Error: ' + res.statusText);
        return res.json();
    }

    /**
     * Deduct credits for a performed task
     */
    async useCredits(userId: string, amount: number, type: 'free' | 'paid' = 'paid') {
        const res = await fetch(`${this.baseUrl}/api/v1/credits/deduct`, {
            method: 'POST',
            headers: { 
                'x-api-secret': this.apiSecret,
                'x-app-id': this.appId,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ userId, amount, type })
        });
        if (!res.ok) {
            const error = await res.json();
            throw new Error(error.error || 'Failed to deduct credits');
        }
        return res.json();
    }

    /**
     * Validate a license key for this specific app
     */
    async validateLicense(licenseKey: string) {
        try {
            const res = await fetch(`${this.baseUrl}/api/v1/licenses/validate?key=${licenseKey}&appId=${this.appId}`, {
                headers: { 
                    'x-api-secret': this.apiSecret
                }
            });
            return await res.json();
        } catch (error: unknown) {
            console.error('RandoranSDK error:', error);
            const message = error instanceof Error ? error.message : 'Unknown error';
            return { valid: false, error: message };
        }
    }

    /**
     * Get redirect URL for top-up
     */
    getTopUpUrl() {
        return `${this.baseUrl}/dashboard`;
    }
}
