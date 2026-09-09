/**
 * Email-unavailable recovery APIs.
 * TODO(api): replace stubs with real endpoints once backend contract is ready.
 */

/**
 * Confirm account identity before email rebind recovery.
 * @param {{ email: string }} data
 */
export const confirmEmailUnavailableAccount = async (data) => {
    // TODO(api): POST real confirm endpoint
    // Temporary switch for UI testing:
    //   EXPO_PUBLIC_EMAIL_UNAVAILABLE_STUB_OUTCOME=no_ga_or_passkey|distributor|proceed
    const stubOutcome = process.env.EXPO_PUBLIC_EMAIL_UNAVAILABLE_STUB_OUTCOME || 'proceed'

    await new Promise((resolve) => setTimeout(resolve, 300))

    if (stubOutcome === 'distributor') {
        return {
            extra: { code: 0 },
            data: { is_distributor: true, email: data?.email },
        }
    }
    if (stubOutcome === 'no_ga_or_passkey') {
        return {
            extra: { code: 0 },
            data: { has_2fa: false, has_passkey: false, email: data?.email },
        }
    }

    return {
        extra: { code: 0 },
        data: {
            email: data?.email,
            has_2fa: true,
            has_passkey: true,
            is_distributor: false,
        },
    }
}

/**
 * Submit identity verification for email recovery.
 * @param {object} payload
 */
export const submitEmailUnavailableVerify = async (payload) => {
    // TODO(api): POST real verify endpoint
    await new Promise((resolve) => setTimeout(resolve, 300))
    return {
        extra: { code: 0 },
        data: {
            verify_ticket: `stub_ticket_${Date.now()}`,
            email: payload?.email,
        },
    }
}

/**
 * Rebind email after successful recovery verification.
 * @param {object} payload
 */
export const rebindEmailAfterRecovery = async (payload) => {
    // TODO(api): POST real rebind endpoint
    await new Promise((resolve) => setTimeout(resolve, 300))
    return {
        extra: { code: 0 },
        data: {
            email: payload?.new_email,
        },
    }
}
