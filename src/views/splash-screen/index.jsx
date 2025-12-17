import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react'

import { useTranslation } from 'react-i18next'
import { useSelector, useDispatch } from 'react-redux'
import AnimatedSplashScreen from './components/AnimatedSplashScreen'

const SplashScreenPage = ({ children }) => {
    return <AnimatedSplashScreen></AnimatedSplashScreen>
}

export default SplashScreenPage
