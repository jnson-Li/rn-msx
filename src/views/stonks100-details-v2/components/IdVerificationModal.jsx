import {
    View,
    TouchableWithoutFeedback,
    Pressable,
    StyleSheet,
    Modal as RNModal,
} from 'react-native'
import { Button, ButtonText, ButtonSpinner, ButtonIcon, ButtonGroup } from '@/components/ui/button'
import { Image } from 'expo-image'
import LottieView from 'lottie-react-native'
import { stockKycUpload } from '@/api/us-trade.js'
import { Heading } from '@/components/ui/heading'
import {
    Modal,
    ModalBackdrop,
    ModalContent,
    ModalCloseButton,
    ModalHeader,
    ModalBody,
    ModalFooter,
} from '@/components/ui/modal'
import { Icon as GUIcon, CloseIcon } from '@/components/ui/icon'
import { AlertContext } from '@/layout/AlertContext'
import { useState, useRef, useEffect, useContext } from 'react'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import Icon from '@/components/Icon'
import NoProfilePictureDark from '@/assets/images/us-trade/NoProfilePictureDark.png'
import NoProfilePictureLight from '@/assets/images/us-trade/NoProfilePictureLight.png'
import unpassBlack from '@/assets/images/us-trade/upass_black.png'
import unpassWhite from '@/assets/images/us-trade/unpass_white.png'
import finishSmallDark from '@/assets/lottie/finish/small/finish_small_dark.json'
import finishSmallLight from '@/assets/lottie/finish/small/finish_small_light.json'
// import { setType } from '@/store/slices/homeslices'
import * as ImagePicker from 'expo-image-picker'
import * as Linking from 'expo-linking'
import AsyncStorage from '@react-native-async-storage/async-storage'
import AppText from '@/components/AppText'

const apiUrl = process.env.EXPO_PUBLIC_VITE_API_PATH

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB 大小限制

const IdVerificationModal = ({ close, statusKYC, setType }) => {
    const dispatch = useDispatch()
    const { showAlert } = useContext(AlertContext)
    const { t, i18n } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const { KYCstate } = useSelector((state) => state.home)
    const successAnimationRef = useRef(null)
    const [status, requestPermission] = ImagePicker.useMediaLibraryPermissions()
    const [showModal, setShowModal] = useState(false)
    const [isUploading, setIsUploading] = useState(false)

    const [images, setImages] = useState([])
    const [previewIndex, setPreviewIndex] = useState(null)
    const successAnimationSource = theme === 'dark' ? finishSmallDark : finishSmallLight
    const tipConfigs = {
        driving_license: t('stonks_please_take_photo_back_your_license'),
        identity_card: t('stonks_please_upload_id_car'),
        permanent_card: t('stonks_please_take_photos_information_clear_complete'),
        passport: t('stonks_take_entire_passport_photo_page'),
    }

    console.log('requestPermission', status)

    const deleteImage = (index) => {
        const newArr = images.filter((_, i) => i !== index)
        setImages(newArr)
    }

    // 添加文件大小验证函数
    const beforeUpload = (file) => {
        const hasActiveUser = file.some((user) => user.fileSize > MAX_FILE_SIZE)
        if (hasActiveUser) {
            showAlert(`${t('stonks_picture_limite').replace('{num}', '10')}`, { type: 'error' })
            return
        }
        setImages([...images, ...file])
    }

    const handelSend = () => {
        if (status === null || (status?.canAskAgain && status?.accessPrivileges == 'none')) {
            requestPermission()
        } else if (!status?.granted) {
            setShowModal(true)
        } else if (status?.granted) {
            handlePickAndUpload()
        }
    }
    const handlePickAndUpload = async () => {
        try {
            // 2. 上传图片
            if (images.length == 2) {
                const result = await handleUploadAllFile()
                return
            }
            // 1. 选择图片
            const uris = await pickImages()
            if (uris.length === 0) return
            console.log('[ 选中图片 ] >', uris)
            beforeUpload(uris)
        } catch (error) {
            console.log(error)
        }
    }

    const pickImages = async () => {
        let count = images.length == 0 ? 2 : 1

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaType,
            allowsEditing: false, // 多选时不允许裁剪单张图片
            allowsMultipleSelection: true, // 关键参数：启用多选
            selectionLimit: count,
            quality: 0.7,
        })
        console.log('选择图片·', result)

        if (!result.canceled) {
            return result.assets
        }
        return []
    }
    const handleUploadAllFile = async () => {
        setIsUploading(true)
        const url = `${apiUrl}/api/v1/stock_kyc/upload`
        const token = await AsyncStorage.getItem('token')
        try {
            let formData = new FormData()
            // 使用 switch 将 key 转换为对应的 id_type 数值
            let idTypeValue
            switch (statusKYC) {
                case 'identity_card':
                    idTypeValue = 1 // 身份证
                    break
                case 'passport':
                    idTypeValue = 2 // 护照
                    break
                case 'driving_license':
                    idTypeValue = 3 // 驾照
                    break
                case 'permanent_card':
                    idTypeValue = 4 // 长期居留卡
                    break
                default:
                    idTypeValue = 5 // 其他
            }
            formData.append('id_type', idTypeValue) // 使用转换后的数值

            images.forEach((item, index) => {
                formData.append(`photo${index + 1}`, {
                    uri: item.uri,

                    name: item.fileName || `photo${index + 1}.jpg`,
                    type: item.mimeType || 'image/jpeg',
                })
            })

            const res = await fetch(url, {
                method: 'POST',
                headers: {
                    Authorization: token,
                },
                body: formData,
            })

            const text = await res.text()
            const json = JSON.parse(text)
            if (json.code == 0) {
                showAlert(`${t('okd_upload_success_label')}`)
                setImages([])
                close()
            } else {
                showAlert(json.msg || t('stonks_error_upload_failed'), { type: 'error' })
            }
        } catch (error) {
            showAlert(t('stonks_error_upload_failed'), { type: 'error' })
            console.error('上传kyc失败', error)
        } finally {
            setIsUploading(false)
        }
    }

    useEffect(() => {
        if (statusKYC === 'home') {
            setImages([])
        }
    }, [statusKYC])

    useEffect(() => {
        if (statusKYC !== 'pass') return
        successAnimationRef.current?.play()
    }, [statusKYC, successAnimationSource])

    return (
        <View>
            {statusKYC === 'home' && (
                <View className="w-full h-full">
                    <View className="flex flex-col gap-[8px]">
                        <AppText
                            className="font-[500] text-[16px] text-[--color-text]"
                            fontFamily="medium"
                        >{`${t('stonks_confirm_your_identity')}`}</AppText>
                        <AppText className="text-[--color-text-weak]" fontFamily="regular">{`${t(
                            'stonks_infor_verify_your_identity',
                        )}`}</AppText>
                    </View>
                    <AppText
                        className="mt-[32px] mb-[16px]"
                        fontFamily="regular"
                    >{`${t('stonks_choose_following_options')}`}</AppText>
                    <VStack>
                        <Pressable
                            onPress={() => setType('driving_license')}
                            className="flex-row items-center justify-between px-4 border-t border-[--color-border-line] py-4"
                        >
                            <HStack className="items-center gap-2">
                                <View className="w-9 h-9 rounded-full bg-[--color-text] items-center justify-center">
                                    <Icon
                                        size={16}
                                        className=" text-[--bg-color]"
                                        icon="&#xe659;"
                                    />
                                </View>
                                <AppText className="text-[--color-text]" fontFamily="regular">{`${t('stonks_upload_your_license')}`}</AppText>
                            </HStack>
                            <Icon size={20} className=" text-[--color-text]" icon="&#xe657;" />
                        </Pressable>
                        <Pressable
                            onPress={() => setType('identity_card')}
                            className="flex-row items-center justify-between px-4 border-t border-[--color-border-line] py-4"
                        >
                            <HStack className="items-center gap-2">
                                <View className="w-9 h-9 rounded-full bg-[--color-text] items-center justify-center">
                                    <Icon
                                        size={16}
                                        className=" text-[--bg-color]"
                                        icon="&#xe659;"
                                    />
                                </View>
                                <AppText className="text-[--color-text]" fontFamily="regular">{`${t('stonks_id_card')}`}</AppText>
                            </HStack>
                            <Icon size={20} className=" text-[--color-text]" icon="&#xe657;" />
                        </Pressable>
                        <Pressable
                            onPress={() => setType('permanent_card')}
                            className="flex-row items-center justify-between px-4 border-t border-[--color-border-line] py-4"
                        >
                            <HStack className="items-center gap-2">
                                <View className="w-9 h-9 rounded-full bg-[--color-text] items-center justify-center">
                                    <Icon
                                        size={16}
                                        className=" text-[--bg-color]"
                                        icon="&#xe659;"
                                    />
                                </View>
                                <AppText className="text-[--color-text]" fontFamily="regular">{`${t('stonks_permanent_residence_card')}`}</AppText>
                            </HStack>
                            <Icon size={20} className=" text-[--color-text]" icon="&#xe657;" />
                        </Pressable>
                        <Pressable
                            onPress={() => setType('passport')}
                            className="flex-row items-center justify-between px-4 border-t border-[--color-border-line] py-4"
                        >
                            <HStack className="items-center gap-2">
                                <View className="w-9 h-9 rounded-full bg-[--color-text] items-center justify-center">
                                    <Icon
                                        size={16}
                                        className=" text-[--bg-color]"
                                        icon="&#xe659;"
                                    />
                                </View>
                                <AppText className="text-[--color-text]" fontFamily="regular">{`${t('stonks_upload_your_passport')}`}</AppText>
                            </HStack>
                            <Icon size={20} className=" text-[--color-text]" icon="&#xe657;" />
                        </Pressable>
                    </VStack>
                </View>
            )}

            {statusKYC != 'home' && statusKYC != 'pending' && statusKYC != 'unpass' && (
                <VStack className="w-full h-full">
                    <AppText
                        className="font-[500] text-[16px] text-[--color-text]"
                        fontFamily="medium"
                    >{`${t('stonks_upload_your_document')}`}</AppText>
                    <AppText
                        className="text-[--color-text-weak] mt-4 mb-8"
                        fontFamily="regular"
                    >
                        {tipConfigs[statusKYC]}
                    </AppText>
                    <VStack className="w-full h-60">
                        {images.length > 0 ? (
                            <View className="flex-row items-center justify-evenly">
                                {images.map((item, index) => (
                                    <Pressable
                                        onPress={() => {
                                            setPreviewIndex(index)
                                        }}
                                        key={index}
                                        className="rounded-xl h-40 w-40 items-center justify-center  bg-[--color-background-primary100]"
                                    >
                                        <Pressable
                                            style={{
                                                position: 'absolute',
                                                top: -10,
                                                right: -10,
                                                zIndex: 1,
                                                borderRadius: 10,
                                            }}
                                            onPress={() => deleteImage(index)}
                                        >
                                            <Icon
                                                size={20}
                                                className=" text-[#ea5c5b]"
                                                icon="&#xe66e;"
                                            />
                                        </Pressable>
                                        <Image
                                            source={item.uri}
                                            style={{
                                                width: 120,
                                                height: 120,
                                            }}
                                            contentFit="contain"
                                        />
                                    </Pressable>
                                ))}
                                {images.length == 1 && (
                                    <Pressable
                                        onPress={() => {
                                            handelSend()
                                        }}
                                        className="items-center justify-center h-40 w-40 rounded-xl bg-[--color-background-primary100]"
                                    >
                                        <Icon
                                            size={30}
                                            className=" text-[--color-text]"
                                            icon="&#xe660;"
                                        />
                                    </Pressable>
                                )}
                            </View>
                        ) : (
                            <Image
                                source={
                                    theme == 'light' ? NoProfilePictureLight : NoProfilePictureDark
                                }
                                style={{
                                    width: '100%',
                                    height: 200,
                                }}
                                contentFit="contain"
                            />
                        )}
                    </VStack>

                    <Button
                        isDisabled={isUploading}
                        className="w-full h-14 rounded-full mt-8 px-4 bg-[--color-text] items-center justify-center"
                        onPress={() => handelSend()}
                    >
                        {isUploading && <ButtonSpinner color={'#d9d9d9'} />}
                        <ButtonText className="text-[--color-text-high] text-lg">
                            {!images.length
                                ? `${t('stonks_upload_photo')}`
                                : images.length === 1
                                  ? `${t('stonks_continue_uploading')}`
                                  : `${t('stonks_confirm_upload')}`}
                        </ButtonText>
                    </Button>
                </VStack>
            )}

            {statusKYC == 'unpass' && (
                <VStack className="w-full h-full">
                    <VStack className=" gap-[8px]">
                        <AppText
                            className="text-[16px] font-[500] text-[--color-text]"
                            fontFamily="medium"
                        >{`${t('stonks_unable_verify_photo')}`}</AppText>
                        <AppText className="text-[--color-text-weak]" fontFamily="regular">
                            {`${t('stonks_please_follow_verify_identity')}`}
                        </AppText>
                    </VStack>
                    <VStack className=" gap-[16px] justify-center items-center mt-auto mb-auto">
                        <Image
                            source={theme == 'light' ? unpassWhite : unpassBlack}
                            style={{
                                width: '100%',
                                height: 200,
                            }}
                            contentFit="contain"
                        />
                        <AppText className="text-[--color-text-weak]" fontFamily="regular">
                            {`${t('stonks_make_encoded_bottom_accurate')}`}
                        </AppText>
                    </VStack>

                    <Button
                        className="w-full h-14 rounded-full mt-8 px-4 bg-[--color-text] items-center justify-center"
                        onPress={() => setType('home')}
                    >
                        <ButtonText className="text-[--color-text-high] text-lg">
                            {`${t('stonks_reupload')}`}
                        </ButtonText>
                    </Button>
                </VStack>
            )}

            {statusKYC == 'pending' && (
                <VStack className="items-start w-full h-full">
                    <VStack>
                        <AppText
                            className="text-[16px] font-[500] text-[--color-text]"
                            fontFamily="medium"
                        >
                            {t('stonks_verifying_document')}
                        </AppText>
                        <AppText
                            className="text-[--color-text-weak] mt-4"
                            fontFamily="regular"
                        >
                            {t('stonks_please_may_minutes')}
                        </AppText>
                    </VStack>

                    <Button
                        className="w-full h-14 rounded-full mt-72 px-4 bg-[--color-text] items-center justify-center"
                        onPress={() => close()}
                    >
                        <ButtonText className="text-[--color-text-high] text-lg">
                            {`${t('stonks_got_it')}`}
                        </ButtonText>
                    </Button>
                </VStack>
            )}

            {statusKYC == 'pass' && (
                <VStack className="w-full h-full">
                    <VStack className=" gap-[8px]">
                        <AppText
                            className="text-[16px] font-[500] text-[--color-text]"
                            fontFamily="medium"
                        >{`${t('stonks_verification_successful')}`}</AppText>
                        <AppText className="text-[--color-text-weak]" fontFamily="regular">{`${t(
                            'stonks_uploaded_information_verified',
                        )}`}</AppText>
                    </VStack>
                    <View className="flex items-center justify-center mt-auto mb-auto">
                        <LottieView
                            ref={successAnimationRef}
                            source={successAnimationSource}
                            style={{
                                width: 200,
                                height: 200,
                            }}
                            resizeMode="contain"
                            autoPlay={false}
                            loop={false}
                        />
                    </View>

                    <Button
                        className="w-full h-14 rounded-full mt-8 px-4 bg-[--color-text] items-center justify-center"
                        onPress={() => {
                            setType('pass')
                            close()
                        }}
                    >
                        <ButtonText className="text-[--color-text-high] text-lg">
                            {`${t('stonks_start_trading')}`}
                        </ButtonText>
                    </Button>
                </VStack>
            )}

            <Modal
                isOpen={showModal}
                onClose={() => {
                    setShowModal(false)
                }}
                size="md"
            >
                <ModalBackdrop className="bg-[#222]" />
                <ModalContent className="bg-[--bg-color] border-0">
                    <ModalHeader>
                        <Heading size="md" className="text-[--color-text]">
                            {t('no_permission')}
                        </Heading>
                        <ModalCloseButton>
                            <GUIcon
                                as={CloseIcon}
                                size="md"
                                className="stroke-background-400 group-[:hover]/modal-close-button:stroke-background-700 group-[:active]/modal-close-button:stroke-background-900 group-[:focus-visible]/modal-close-button:stroke-background-900"
                            />
                        </ModalCloseButton>
                    </ModalHeader>
                    <ModalBody>
                        <AppText className="text-[--color-text]" fontFamily="regular">
                            {t('common_permission_photograph')}
                        </AppText>
                    </ModalBody>
                    <ModalFooter>
                        <Button
                            variant="outline"
                            action="secondary"
                            onPress={() => {
                                setShowModal(false)
                            }}
                        >
                            <ButtonText>{t('colisting_general_btn_cancel')}</ButtonText>
                        </Button>
                        <Button
                            onPress={() => {
                                setShowModal(false)
                                Linking.openSettings()
                            }}
                        >
                            <ButtonText>{t('trade_banner_btn_go_to_settings')}</ButtonText>
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
            {/* 全屏预览模态框 */}
            <RNModal visible={previewIndex !== null} transparent={false}>
                <Pressable
                    className="w-16 h-16 rounded-full z-10 absolute right-4 top-32 items-center justify-center  bg-[--color-background-primary300]"
                    onPress={() => setPreviewIndex(null)}
                >
                    <Icon size={24} className=" text-[#fff]" icon="&#xe66e;" />
                </Pressable>
                <Image
                    source={images[previewIndex]}
                    style={{
                        width: '100%',
                        height: '100%',
                    }}
                    contentFit="contain"
                />
            </RNModal>
        </View>
    )
}
export default IdVerificationModal
