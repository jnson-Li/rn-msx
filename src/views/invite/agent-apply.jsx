import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
    View,
    ScrollView,
    Pressable,
    TextInput,
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
} from 'react-native'
import { useSelector } from 'react-redux'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import BottomCard from '@/components/BottomCard'
import ChevronDownIcon from '@/assets/icon/ChevronDownIcon'
import ChooseIcon from '@/assets/icon/trade/ChooseIcon'
import { jsTheme } from '@/theme/jstheme'
import { useAppFontStyle } from '@/components/AppText'
import { submitAgentApplication } from '@/api/invite'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'

const ps = (n) => proportionalScale(n)
const pv = (n) => proportionalVerticalScale(n)
const pf = (n) => proportionalFontScale(n)

const EXPERIENCE_MAX_LENGTH = 200

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/

const KOL_FANS_OPTIONS = [
    { key: '500-1000', label: '500 ~ 1000' },
    { key: '1000-5000', label: '1000 ~ 5000' },
    { key: '5000-10000', label: '5000 ~ 10000' },
    { key: '10000-50000', label: '10000 ~ 50000' },
    { key: '50000+', label: '50000+' },
]

const getAgentExperienceOptions = (t) => [
    { key: 'none', label: t('invite_agent_experience_none') },
    { key: 'less_than_1_year', label: t('invite_agent_experience_less_than_1') },
    { key: '1_to_3_years', label: t('invite_agent_experience_1_to_3') },
    { key: 'more_than_3_years', label: t('invite_agent_experience_more_than_3') },
]

const getCountOptions = (t) => [
    { key: '0-10', label: t('invite_agent_count_0_10') },
    { key: '10-50', label: t('invite_agent_count_10_50') },
    { key: '50-100', label: t('invite_agent_count_50_100') },
    { key: '100-500', label: t('invite_agent_count_100_500') },
    { key: '500+', label: t('invite_agent_count_500_plus') },
]

const getPickerConfig = (t) => ({
    agentExperience: {
        title: t('invite_agent_experience_title'),
        options: getAgentExperienceOptions(t),
    },
    kolFans: { title: t('invite_agent_kol_fans_title'), options: KOL_FANS_OPTIONS },
    expectedPromo: {
        title: t('invite_agent_expected_promo_title'),
        options: getCountOptions(t),
    },
})

const FieldLabel = ({ label, required }) => (
    <View style={styles.labelRow}>
        <AppText
            className="text-[--color-text-subtle]"
            style={styles.labelText}
            fontFamily="regular"
            useFontForAllLanguages
        >
            {label}
        </AppText>
        {required ? (
            <AppText className="text-[--color-text-error]" style={styles.requiredMark} fontFamily="regular">
                {' *'}
            </AppText>
        ) : null}
    </View>
)

const TextField = ({
    label,
    required,
    value,
    onChangeText,
    placeholder,
    fieldKey,
    focusedField,
    onFocus,
    onBlur,
    keyboardType,
    multiline,
    maxLength,
    style,
    errorText,
}) => {
    const theme = useSelector((state) => state.user.theme)
    const palette = jsTheme[theme]
    const inputFontStyle = useAppFontStyle({ fontFamily: 'regular', useFontForAllLanguages: true })
    const isFocused = focusedField === fieldKey

    return (
        <View style={[styles.field, style]}>
            {label ? <FieldLabel label={label} required={required} /> : null}
            <View
                style={[
                    styles.inputBox,
                    multiline && styles.inputBoxMultiline,
                    {
                        borderColor: isFocused ? palette.colorTextError : 'transparent',
                        borderWidth: isFocused ? 1 : 0,
                    },
                ]}
                className="bg-[--color-bg-rh]"
            >
                <TextInput
                    value={value}
                    onChangeText={onChangeText}
                    onFocus={() => onFocus(fieldKey)}
                    onBlur={() => onBlur(fieldKey)}
                    placeholder={placeholder}
                    placeholderTextColor={palette.colorTextSubtleWeak}
                    keyboardType={keyboardType}
                    multiline={multiline}
                    maxLength={maxLength}
                    textAlignVertical={multiline ? 'top' : 'center'}
                    style={[
                        inputFontStyle,
                        styles.input,
                        multiline && styles.inputMultiline,
                        { color: palette.colorText },
                    ]}
                />
            </View>
            {errorText ? (
                <AppText
                    className="text-[--color-text-error]"
                    style={styles.errorText}
                    fontFamily="regular"
                >
                    {errorText}
                </AppText>
            ) : null}
        </View>
    )
}

const SelectField = ({ label, required, value, options, fieldKey, onOpen, style }) => {
    const theme = useSelector((state) => state.user.theme)
    const palette = jsTheme[theme]
    const selectedLabel = options.find((o) => o.key === value)?.label ?? ''

    return (
        <View style={[styles.field, style]}>
            <FieldLabel label={label} required={required} />
            <Pressable
                style={styles.inputBox}
                className="bg-[--color-bg-rh]"
                onPress={() => onOpen(fieldKey)}
            >
                <AppText
                    className="text-[--color-text]"
                    style={styles.selectText}
                    fontFamily="regular"
                >
                    {selectedLabel}
                </AppText>
                <ChevronDownIcon width={ps(10)} height={pv(6)} fill={palette.colorText} />
            </Pressable>
        </View>
    )
}

const AgentApply = () => {
    const { t } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const palette = jsTheme[theme]
    const insets = useSafeAreaInsets()
    const inputFontStyle = useAppFontStyle({ fontFamily: 'regular', useFontForAllLanguages: true })

    const pickerSheetRef = useRef(null)
    const isPickerVisibleRef = useRef(false)

    const [form, setForm] = useState({
        name: '',
        phone: '',
        email: '',
        wechat: '',
        telegram: '',
        agentExperience: 'none',
        kolFans: '500-1000',
        country: '',
        expectedPromo: '0-10',
        media: '',
        experience: '',
    })
    const [focusedField, setFocusedField] = useState(null)
    const [activePicker, setActivePicker] = useState(null)
    const [emailError, setEmailError] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const pickerConfigMap = useMemo(() => getPickerConfig(t), [t])
    const placeholderText = t('commonall_enterfield_text_please_enter')

    const updateField = useCallback((key, value) => {
        setForm((prev) => ({ ...prev, [key]: value }))
    }, [])

    const handleFocus = useCallback((key) => setFocusedField(key), [])
    const handleBlur = useCallback((key) => {
        setFocusedField((prev) => (prev === key ? null : prev))
        if (key === 'email') {
            const trimmed = form.email.trim()
            if (trimmed && !EMAIL_REGEX.test(trimmed)) {
                setEmailError(t('agent_application_invalid_email'))
            } else {
                setEmailError('')
            }
        }
    }, [form.email, t])

    const handleOpenPicker = useCallback((fieldKey) => {
        setActivePicker(fieldKey)
    }, [])

    useEffect(() => {
        if (activePicker) {
            const frame = requestAnimationFrame(() => pickerSheetRef.current?.open())
            return () => cancelAnimationFrame(frame)
        }
        if (isPickerVisibleRef.current) {
            pickerSheetRef.current?.close()
        }
    }, [activePicker])

    const handlePickerChanges = useCallback((visible) => {
        isPickerVisibleRef.current = visible
        if (!visible) setActivePicker(null)
    }, [])

    const handlePickerDismiss = useCallback(() => {
        isPickerVisibleRef.current = false
        setActivePicker(null)
    }, [])

    const handlePickerSelect = useCallback(
        (key) => {
            if (activePicker) {
                updateField(activePicker, key)
            }
            pickerSheetRef.current?.close()
        },
        [activePicker, updateField],
    )

    const isFormValid = useMemo(() => {
        const emailTrimmed = form.email.trim()
        return (
            form.name.trim() &&
            form.phone.trim() &&
            emailTrimmed &&
            EMAIL_REGEX.test(emailTrimmed) &&
            form.wechat.trim() &&
            form.telegram.trim()
        )
    }, [form])

    const pickerConfig = activePicker ? pickerConfigMap[activePicker] : null

    return (
        <View className="flex-1 bg-[--bg-color]">
            <KeyboardAvoidingView
                className="flex-1"
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView
                    className="flex-1"
                    bounces={false}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={[
                        styles.scrollContent,
                        { paddingBottom: pv(120) + insets.bottom },
                    ]}
                >
                    <TextField
                        label={t('invite_agent_applicant_name')}
                        required
                        fieldKey="name"
                        value={form.name}
                        onChangeText={(text) => updateField('name', text)}
                        focusedField={focusedField}
                        onFocus={handleFocus}
                        onBlur={handleBlur}
                        placeholder={placeholderText}
                    />

                    <View style={styles.stackedGroup}>
                        <TextField
                            label={t('invite_agent_contact_phone')}
                            required
                            fieldKey="phone"
                            value={form.phone}
                            onChangeText={(text) => updateField('phone', text)}
                            focusedField={focusedField}
                            onFocus={handleFocus}
                            onBlur={handleBlur}
                            keyboardType="phone-pad"
                            placeholder={placeholderText}
                        />
                        <TextField
                            label={t('invite_agent_contact_email')}
                            required
                            fieldKey="email"
                            value={form.email}
                            onChangeText={(text) => {
                                updateField('email', text)
                                if (emailError) setEmailError('')
                            }}
                            focusedField={focusedField}
                            onFocus={handleFocus}
                            onBlur={handleBlur}
                            keyboardType="email-address"
                            errorText={emailError}
                            placeholder={placeholderText}
                        />
                    </View>

                    <View style={styles.rowGroup}>
                        <TextField
                            label={t('invite_agent_wechat')}
                            required
                            fieldKey="wechat"
                            value={form.wechat}
                            onChangeText={(text) => updateField('wechat', text)}
                            focusedField={focusedField}
                            onFocus={handleFocus}
                            onBlur={handleBlur}
                            style={styles.rowItem}
                            placeholder={placeholderText}
                        />
                        <TextField
                            label={t('invite_agent_telegram')}
                            required
                            fieldKey="telegram"
                            value={form.telegram}
                            onChangeText={(text) => updateField('telegram', text)}
                            focusedField={focusedField}
                            onFocus={handleFocus}
                            onBlur={handleBlur}
                            style={styles.rowItem}
                            placeholder={placeholderText}
                        />
                    </View>

                    <View style={styles.rowGroup}>
                        <SelectField
                            label={t('invite_agent_experience_title')}
                            required
                            fieldKey="agentExperience"
                            value={form.agentExperience}
                            options={getAgentExperienceOptions(t)}
                            onOpen={handleOpenPicker}
                            style={styles.rowItem}
                        />
                        <TextField
                            label={t('invite_agent_country_optional')}
                            fieldKey="country"
                            value={form.country}
                            onChangeText={(text) => updateField('country', text)}
                            focusedField={focusedField}
                            onFocus={handleFocus}
                            onBlur={handleBlur}
                            style={styles.rowItem}
                            placeholder={placeholderText}
                        />
                    </View>

                    <View style={styles.rowGroup}>
                        <SelectField
                            label={t('invite_agent_kol_fans_title')}
                            required
                            fieldKey="kolFans"
                            value={form.kolFans}
                            options={KOL_FANS_OPTIONS}
                            onOpen={handleOpenPicker}
                            style={styles.rowItem}
                        />
                        <SelectField
                            label={t('invite_agent_expected_promo_title')}
                            fieldKey="expectedPromo"
                            value={form.expectedPromo}
                            options={getCountOptions(t)}
                            onOpen={handleOpenPicker}
                            style={styles.rowItem}
                        />
                    </View>

                    <TextField
                        label={t('invite_agent_media_optional')}
                        fieldKey="media"
                        value={form.media}
                        onChangeText={(text) => updateField('media', text)}
                        focusedField={focusedField}
                        onFocus={handleFocus}
                        onBlur={handleBlur}
                        placeholder={placeholderText}
                    />

                    <View style={styles.field}>
                        <FieldLabel label={t('invite_agent_experience_desc_optional')} />
                        <View
                            style={[
                                styles.inputBox,
                                styles.inputBoxMultiline,
                                styles.experienceBox,
                                {
                                    borderColor:
                                        focusedField === 'experience'
                                            ? palette.colorTextError
                                            : 'transparent',
                                    borderWidth: focusedField === 'experience' ? 1 : 0,
                                },
                            ]}
                            className="bg-[--color-bg-rh]"
                        >
                            <TextInput
                                value={form.experience}
                                onChangeText={(text) =>
                                    updateField(
                                        'experience',
                                        text.slice(0, EXPERIENCE_MAX_LENGTH),
                                    )
                                }
                                onFocus={() => handleFocus('experience')}
                                onBlur={() => handleBlur('experience')}
                                placeholder={placeholderText}
                                placeholderTextColor={palette.colorTextSubtleWeak}
                                multiline
                                maxLength={EXPERIENCE_MAX_LENGTH}
                                textAlignVertical="top"
                                style={[
                                    inputFontStyle,
                                    styles.input,
                                    styles.inputMultiline,
                                    { color: palette.colorText },
                                ]}
                            />
                            <View style={styles.counterRow}>
                                <AppText
                                    className="text-[--color-text-subtle-weak]"
                                    style={styles.counterText}
                                    fontFamily="regular"
                                >
                                    {form.experience.length}/{EXPERIENCE_MAX_LENGTH}
                                </AppText>
                            </View>
                        </View>
                    </View>
                </ScrollView>

                <View
                    className="bg-[--bg-color]"
                    style={[
                        styles.footer,
                        { paddingBottom: Math.max(insets.bottom, pv(12)) },
                    ]}
                >
                    <AppButton
                        type={isFormValid ? 'green' : 'contrast'}
                        disabled={!isFormValid}
                        className="rounded-full"
                        style={{ height: pv(44), minHeight: pv(44) }}
                        textClassName="text-center"
                        textStyle={{ fontSize: pf(16), lineHeight: pv(22) }}
                        onPress={async () => {
                            if (submitting) return
                            setSubmitting(true)
                            try {
                                const res = await submitAgentApplication(form)
                                if (res && res.extra && res.extra.code === 0) {
                                    // TODO: 提交成功后的处理，如弹窗提示或跳转
                                }
                            } catch (error) {
                                console.error('提交代理申请失败:', error)
                            } finally {
                                setSubmitting(false)
                            }
                        }}
                    >
                        {t('invite_agent_submit')}
                    </AppButton>
                </View>
            </KeyboardAvoidingView>

            <BottomCard
                ref={pickerSheetRef}
                name="agentApplyPicker"
                scrollEnabled={false}
                enableDynamicSizing
                handleChanges={handlePickerChanges}
                handleDismiss={handlePickerDismiss}
            >
                <View style={styles.sheetContent}>
                    {pickerConfig?.options.map((option) => {
                        const isSelected =
                            activePicker && form[activePicker] === option.key
                        return (
                            <Pressable
                                key={option.key}
                                style={styles.sheetOptionRow}
                                onPress={() => handlePickerSelect(option.key)}
                            >
                                <AppText
                                    className="text-[--color-text]"
                                    style={styles.sheetOptionText}
                                    fontFamily="regular"
                                    useFontForAllLanguages
                                >
                                    {option.label}
                                </AppText>
                                {isSelected ? <ChooseIcon size={ps(16)} /> : null}
                            </Pressable>
                        )
                    })}
                </View>
            </BottomCard>
        </View>
    )
}

const styles = StyleSheet.create({
    scrollContent: {
        paddingHorizontal: ps(20),
        paddingTop: pv(20),
        gap: pv(20),
    },
    field: {
        gap: pv(6),
    },
    labelRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    labelText: {
        fontSize: pf(12),
    },
    requiredMark: {
        fontSize: pf(12),
    },
    inputBox: {
        height: pv(44),
        borderRadius: ps(8),
        paddingHorizontal: ps(12),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    inputBoxMultiline: {
        height: 'auto',
        minHeight: pv(76),
        alignItems: 'stretch',
        paddingVertical: pv(12),
    },
    experienceBox: {
        gap: pv(12),
    },
    input: {
        flex: 1,
        fontSize: pf(14),
        padding: 0,
        includeFontPadding: false,
    },
    inputMultiline: {
        minHeight: pv(14),
        textAlignVertical: 'top',
    },
    selectText: {
        fontSize: pf(14),
        flex: 1,
    },
    stackedGroup: {
        gap: pv(22),
    },
    rowGroup: {
        flexDirection: 'row',
        gap: ps(14),
    },
    rowItem: {
        flex: 1,
    },
    counterRow: {
        alignItems: 'flex-end',
    },
    counterText: {
        fontSize: pf(12),
    },
    errorText: {
        fontSize: pf(12),
        lineHeight: pv(16),
    },
    footer: {
        paddingHorizontal: ps(20),
        paddingTop: pv(12),
    },
    sheetContent: {
        gap: pv(22),
    },
    sheetOptionRow: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: pv(10),
    },
    sheetOptionText: {
        fontSize: pf(14),
        lineHeight: pv(20),
    },
})

export default AgentApply
