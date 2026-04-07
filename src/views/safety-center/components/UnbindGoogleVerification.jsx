import { useState, useEffect, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useWalletAuth } from '@/hooks/useWalletAuth'
import translations from '@/view/login/code-info'
import { useNav } from '@/components/TopNavBar'
import { Button, Spin, Form, Input, App } from 'antd'
import QRCode from 'react-qr-code'
import AutoModalAndDrawer from '@/components/AutoModalAndDrawer'
import google_bind_authentication from '@/assets/images/google/google_bind_auth.png'
import validator from '@/assets/images/google/validator.png'

import { unbind2FA, replace2FA, sendEmailCode, setup2FA, getUserProfile } from '@/api/auth'
// import { useGeeTestCaptcha } from '@/hooks/useGeeTestCaptcha'
import { useSelector, useDispatch } from 'react-redux'
import CodePrompt from '@/view/login/components/CodePrompt'
import { setUserInfo } from '@/store/auth-slice'

const UnbindGoogleVerification = () => {
    const { t, i18n } = useTranslation()
    const { setNavConfig } = useNav()
    const dispatch = useDispatch()
    const { userInfo } = useSelector((state) => state.auth)

    const { message } = App.useApp()
    // const { containerRef, captchaObj, ready, showCaptcha, captchaStatus, getValidate, reset } =
    //     useGeeTestCaptcha()
    const navigate = useNavigate()
    const [step, setStep] = useState(1)
    const [form] = Form.useForm()
    const [isFormEmailValid, setIsFormEmailValid] = useState(false)
    const [isFormValid, setIsFormValid] = useState(false)
    const [codeLoading, setCodeLoading] = useState(false)
    const [countdown, setCountdown] = useState(0)
    const [firstMAC, setFirstMAC] = useState(false)
    const [googleUnbindNotice, setGoogleUnbindNotice] = useState(false)
    const [isUnbind, setIsUnbind] = useState(true)
    const [googleSecret, setGoogleSecret] = useState(null)
    const [BindLoading, setBindLoading] = useState(false)
    const [MACCodeModal, setMACCodeModal] = useState(false)
    const timerRef = useRef(null)
    // 获取当前语言的翻译
    const currentLang = i18n.language || 'en'
    const t_local = translations[currentLang] || translations.en
    const handleCancel = () => {
        setMACCodeModal(false)
    }
    const setup2FAHandler = async () => {
        console.log('[ type------ ] >')
        if (BindLoading) {
            return
        }
        setBindLoading(true)
        try {
            const values = await form.validateFields()
            const response = await replace2FA({
                '2fa_code': values.googlecode,
                type: '',
            })
            console.log('[ 2fa码返回 ] >', response)
            if (response.code == 0) {
                message.success(t_local.stonks_authenticator_app_change_success)
                navigate(-1)
                setStep(1)
            } else {
                message.error(response.msg)
            }
        } catch (error) {
            console.error('操作失败:', error)
        } finally {
            setBindLoading(false)
        }
    }

    const verification2FA = async () => {
        console.log('[ type------ ] >')
        if (BindLoading) {
            return
        }
        setBindLoading(true)
        try {
            const values = await form.validateFields()
            if (isUnbind) {
                const response = await setup2FA({
                    '2fa_code': values.googlecode,
                    email_code: values.code,
                    type: 'rebind',
                })
                console.log('[ 2fa更换 ] >', response)
                if (response.code == 0) {
                    setGoogleSecret(response.data)
                    setStep(3)
                    form.setFieldValue('googlecode', '')
                } else {
                    message.error(response.msg)
                }
            } else {
                const response = await unbind2FA({
                    '2fa_code': values.googlecode,
                    email_code: values.code,
                })
                console.log('[ 2fa解绑 ] >', response)
                if (response.code == 0) {
                    message.success(t_local.stonks_authenticator_app_unbind_success)
                    const info = await getUserProfile()
                    console.log('[ userInfo ] >', info)
                    dispatch(setUserInfo(info.data))
                    navigate(-1)
                    setStep(1)
                } else {
                    message.error(response.msg)
                }
            }
        } catch (error) {
            console.error('操作失败2fa', error)
        } finally {
            setBindLoading(false)
        }
    }

    // 发送邮箱验证码
    const handleSendCode = async () => {
        if (codeLoading) return
        try {
            // if (!captchaStatus) {
            //     showCaptcha()
            // }
            setCodeLoading(true)
            const response = await sendEmailCode({
                email: userInfo.email,
                code_type: !isUnbind ? '2fa_disable' : '2fa_enable',
            })
            if (response.code === 0) {
                message.success(t('bind_email_success_sent'))
                setFirstMAC(true)
                setCountdown(60)
                timerRef.current = setInterval(() => {
                    setCountdown((prev) => {
                        if (prev <= 1) {
                            clearInterval(timerRef.current)
                            return 0
                        }
                        return prev - 1
                    })
                }, 1000)
            } else {
                message.error(response.msg || t_local.change_email_error_send_failed)
            }
        } catch (error) {
            message.error(t_local.change_email_error_send_failed)
        } finally {
            setCodeLoading(false)
        }
    }

    const onClose = () => {
        setGoogleUnbindNotice(false)
    }

    // 动态标题
    const titleTitle = useMemo(() => {
        if (step === 1) {
            return t_local.stonks_authenticator_app
        } else if (step === 2) {
            return t_local.security_verification
        } else if (step === 3) {
            return t_local.stonks_authenticator_app_change
        }
    }, [step])

    const replaceVerificationHandler = () => {
        setIsUnbind(true)
        setStep(2)
    }

    const UnbindVerificationHandler = () => {
        setIsUnbind(false)
        setGoogleUnbindNotice(true)
    }

    const handlePasteClick = async () => {
        try {
            const clipboardText = await navigator.clipboard.readText()
            form.setFieldValue('googlecode', clipboardText)
            form.validateFields(['googlecode'])
        } catch (err) {
            console.error('无法读取剪贴板内容：', err)
        }
    }

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(googleSecret.secret)
            message.success(t('colisting_share_toast_copied'))
        } catch (err) {
            console.error('复制失败:', err)
        }
    }

    useEffect(() => {
        setNavConfig({
            title: titleTitle,
        })
    }, [setNavConfig, step])

    return (
        <div className="flex flex-col items-center justify-center flex-1">
            {step == 1 && (
                <div className="flex flex-col items-center justify-center w-full mt-6">
                    <div className="flex flex-row items-center justify-center gap-2">
                        <img src={google_bind_authentication} alt="" className="w-[100px]" />
                        <img src={validator} alt="" className="w-[76px]" />
                    </div>
                    <p className="mt-2 text-center text-[14px] font-medium text-[--color-text]">
                        {t_local.google_2fa_protection_tip}
                    </p>
                    <div
                        className="mt-10 flex h-12 w-full flex-row items-center justify-between text-[14px] text-[--color-text]"
                        onClick={() => {
                            replaceVerificationHandler()
                        }}
                    >
                        <p className="text-[14px] font-medium text-[--color-text]">
                            {t_local.stonks_authenticator_app_change}
                        </p>
                        <i className="iconfont icon-arrow-right text-[--color-icon-weak]" />
                    </div>
                    <div
                        className="mt-2 flex h-12 w-full flex-row items-center justify-between text-[14px] text-[--color-text]"
                        onClick={() => {
                            UnbindVerificationHandler()
                        }}
                    >
                        <p className="text-[14px] font-medium text-[--color-text]">
                            {t_local.stonks_authenticator_app_unbind}
                        </p>
                        <i className="iconfont icon-arrow-right text-[--color-icon-weak]" />
                    </div>
                </div>
            )}
            {step == 2 && (
                <Form
                    form={form}
                    layout="vertical"
                    style={{ width: '100%', marginTop: '20px' }}
                    onFieldsChange={() => {
                        const hasErrors = form.getFieldsError().some(({ errors }) => errors.length)
                        const allTouched = form.isFieldsTouched(true)
                        setIsFormEmailValid(allTouched && !hasErrors)
                    }}
                >
                    <Form.Item
                        label={
                            <span className="text-[12px] text-[--color-text-weak]">
                                {t_local.security_email_code}
                            </span>
                        }
                        name="code"
                        rules={[
                            {
                                required: true,
                                max: 6,
                                pattern: /^\d{6}$/,
                                message: t_local.login_code_check,
                            },
                        ]}
                    >
                        <Input
                            suffix={
                                <div className="flex flex-row items-center">
                                    <div
                                        className={`mr-1 cursor-pointer items-center justify-center rounded-full p-0`}
                                    >
                                        {codeLoading ? (
                                            <Spin
                                                className="text-[--color-text-subtle]"
                                                size="small"
                                            />
                                        ) : (
                                            <div
                                                className={`${countdown > 0 ? 'bg-[--color-text-placeholder] text-[--color-text-subtle]' : 'bg-[--color-text-green] text-[#000]'} mr-1 rounded-lg px-2 py-1 text-[12px]`}
                                                onClick={() => {
                                                    countdown == 0 && handleSendCode()
                                                }}
                                            >
                                                {countdown > 0
                                                    ? `${t_local.login_code_time + countdown}S`
                                                    : !firstMAC
                                                      ? t_local.login_send_code
                                                      : t_local.login_resend_code}
                                            </div>
                                        )}
                                    </div>

                                    <i
                                        className={`iconfont cursor-pointer text-[14px] text-[--color-icon-weak]`}
                                        onClick={() => setMACCodeModal(true)}
                                    >
                                        &#xe6b9;
                                    </i>
                                </div>
                            }
                            type="number"
                            className="w-full h-12"
                            placeholder={t_local.stonks_input_captcha}
                        />
                    </Form.Item>
                    <Form.Item
                        label={
                            <span className="text-[12px] text-[--color-text-weak]">
                                {!isUnbind
                                    ? t_local.stonks_authenticator_app_code
                                    : t_local.stonks_authenticator_app_old_code}
                            </span>
                        }
                        name="googlecode"
                        rules={[
                            {
                                required: true,
                                max: 6,
                                pattern: /^\d{6}$/,
                                message: t_local.stonks_valid_captcha_6digits,
                            },
                        ]}
                    >
                        <Input
                            suffix={
                                <div
                                    className="flex flex-row items-center text-[12px] font-medium text-[#55B813]"
                                    onClick={handlePasteClick}
                                >
                                    {t_local.security_paste}
                                </div>
                            }
                            type="number"
                            className="w-full h-12"
                            placeholder={t_local.stonks_input_captcha}
                        />
                    </Form.Item>
                    <Form.Item>
                        <Button
                            onClick={verification2FA}
                            disabled={!isFormEmailValid}
                            className="mt-10"
                            loading={BindLoading}
                        >
                            <p>{t('change_email_next')}</p>
                        </Button>
                    </Form.Item>
                </Form>
            )}
            {step === 3 && (
                <>
                    <div className="my-4 flex w-full flex-row items-center gap-1 rounded-xl border-[--color-border-line] bg-[--color-border-header] p-3 text-[12px] font-semibold leading-3 text-[--color-text]">
                        <i className="iconfont icon-a-tixing2 text-[14px] text-[--color-text]" />
                        <p>{t_local.stonks_authenticator_app_change_withdraw_limit}</p>
                    </div>
                    <div
                        className="mt-8 flex flex-row items-center justify-center bg-[--color-text]"
                        style={{ height: 102, width: 102 }}
                    >
                        <QRCode value={googleSecret.qr_code} size={100} level="M" />
                    </div>
                    <div className="mt-4 w-full px-4 text-[14px] text-[--color-text]">
                        <p className="">{t_local.google_replace_notice_1}</p>
                    </div>
                    <div className="w-full px-4 text-[14px] text-[--color-text]">
                        <p className="">{t_local.stonks_authenticator_app_key_backup_tip}</p>
                    </div>
                    <div className="my-10 flex w-full flex-row items-center justify-between gap-1 rounded-xl border-[--color-border-line] bg-[--color-border-header] p-3 leading-3 text-[--color-text]">
                        <p className="w-4/5 whitespace-normal break-words text-[14px] font-medium leading-5">
                            {googleSecret.secret}
                        </p>
                        <i
                            className="iconfont icon-copy2 text-[14px] text-[--color-text]"
                            onClick={handleCopy}
                        />
                    </div>
                    <Form
                        form={form}
                        layout="vertical"
                        style={{ width: '100%' }}
                        onFieldsChange={() => {
                            const hasErrors = form
                                .getFieldsError()
                                .some(({ errors }) => errors.length)
                            const allTouched = form.isFieldsTouched(true)
                            setIsFormValid(allTouched && !hasErrors)
                        }}
                    >
                        <Form.Item
                            label={
                                <span className="text-[12px] text-[--color-text-weak]">
                                    {t_local.stonks_authenticator_app_new_code}
                                </span>
                            }
                            name="googlecode"
                            rules={[
                                {
                                    required: true,
                                    max: 6,
                                    pattern: /^\d{6}$/,
                                    message: t_local.stonks_valid_captcha_6digits,
                                },
                            ]}
                        >
                            <Input
                                suffix={
                                    <div
                                        className="flex flex-row items-center text-[12px] font-medium text-[#55B813]"
                                        onClick={handlePasteClick}
                                    >
                                        {t_local.security_paste}
                                    </div>
                                }
                                type="number"
                                className="w-full h-12"
                                placeholder={t_local.stonks_input_captcha}
                            />
                        </Form.Item>
                        <Form.Item>
                            <Button
                                onClick={setup2FAHandler}
                                disabled={!isFormValid}
                                className="mt-10"
                                loading={BindLoading}
                            >
                                <p>{t('change_email_next')}</p>
                            </Button>
                        </Form.Item>
                    </Form>
                </>
            )}
            <AutoModalAndDrawer
                title={t_local.google_unbind_notice}
                open={googleUnbindNotice}
                onClose={onClose}
            >
                <div className="flex flex-col justify-between gap-[42px]">
                    <p>{t_local.google_unbind_tip}</p>
                    <div className="mt-8 h-12 w-full items-center justify-center px-4 text-lg text-[--color-text]">
                        <p
                            onClick={() => {
                                setStep(2)
                                onClose()
                            }}
                            className="text-center cursor-pointer"
                        >
                            {t('login_not_code_affirm')}
                        </p>
                    </div>
                </div>
            </AutoModalAndDrawer>
            <CodePrompt open={MACCodeModal} onClose={() => handleCancel()} />
        </div>
    )
}
export default UnbindGoogleVerification
