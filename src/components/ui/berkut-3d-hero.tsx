"use client"

import { useEffect, useRef, useState } from "react"
import * as THREE from "three"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"
import { motion } from "framer-motion"
import { ArrowDown } from "lucide-react"

interface Berkut3DHeroProps {
  isDark?: boolean
  onScrollToPrice: () => void
}

export function Berkut3DHero({
  isDark = true,
  onScrollToPrice,
}: Berkut3DHeroProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const canvasHostRef = useRef<HTMLDivElement>(null)
  const [webglFallback, setWebglFallback] = useState(false)

  useEffect(() => {
    const host = canvasHostRef.current
    if (!host) return

    const initWidth = Math.max(host.clientWidth, 1)
    const initHeight = Math.max(host.clientHeight, 1)

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      })
    } catch {
      setWebglFallback(true)
      return
    }
    setWebglFallback(false)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(
      34,
      initWidth / initHeight,
      0.1,
      100
    )

    const updateCameraDistance = (aspect: number) => {
      // Полный размах модели ~5.1 ед.; подстраиваем дистанцию с запасом на вращение на 360°
      camera.position.set(0, 0, aspect < 1.3 ? 9.2 : aspect < 1.75 ? 8.1 : 7.5)
    }
    updateCameraDistance(initWidth / initHeight)

    renderer.setSize(initWidth, initHeight)
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, initWidth < 768 ? 1.5 : 2)
    )
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = isDark ? 1.25 : 1.18
    host.appendChild(renderer.domElement)

    // Студийная карта отражений (ключ к фотореалистичному блеску стали и бронзы)
    const pmremGenerator = new THREE.PMREMGenerator(renderer)
    const roomEnvironment = new RoomEnvironment()
    const envTarget = pmremGenerator.fromScene(roomEnvironment, 0.04)
    scene.environment = envTarget.texture

    const geometries: THREE.BufferGeometry[] = []
    const trackGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
      geometries.push(geo)
      return geo
    }

    // Премиальные физически корректные материалы (PBR)
    const mirrorSteelMat = new THREE.MeshPhysicalMaterial({
      color: isDark ? 0xf4f4f5 : 0x52525b,
      metalness: 0.98,
      roughness: isDark ? 0.08 : 0.16,
      clearcoat: 0.4,
      clearcoatRoughness: 0.1,
      reflectivity: 1,
    })

    const brushedBronzeMat = new THREE.MeshPhysicalMaterial({
      color: isDark ? 0xc88a3b : 0xb5792e,
      metalness: 0.92,
      roughness: 0.24,
      clearcoat: 0.2,
    })

    const matteRubberMat = new THREE.MeshStandardMaterial({
      color: 0x121214,
      metalness: 0.1,
      roughness: 0.85,
    })

    const darkTitaniumMat = new THREE.MeshStandardMaterial({
      color: 0x1c1c1f,
      metalness: 0.9,
      roughness: 0.28,
    })

    const materials: THREE.Material[] = [
      mirrorSteelMat,
      brushedBronzeMat,
      matteRubberMat,
      darkTitaniumMat,
    ]

    // Создание анатомически точной половины профессиональных ножниц (Offset-дизайн)
    const createProHalf = (isUpper: boolean) => {
      const half = new THREE.Group()
      const dir = isUpper ? 1 : -1
      const zOffset = isUpper ? 0.032 : -0.032

      // 1. Клинок со сложным профилем и сведением к кончику
      const bladeShape = new THREE.Shape()
      bladeShape.moveTo(-0.15, 0.08 * dir)
      bladeShape.lineTo(0.35, 0.11 * dir)
      bladeShape.quadraticCurveTo(1.6, 0.09 * dir, 2.55, 0.01 * dir)
      bladeShape.lineTo(2.58, -0.015 * dir)
      bladeShape.quadraticCurveTo(1.5, -0.14 * dir, 0.25, -0.17 * dir)
      bladeShape.lineTo(-0.18, -0.11 * dir)
      bladeShape.closePath()

      const bladeDepth = 0.036
      const bladeGeo = trackGeo(
        new THREE.ExtrudeGeometry(bladeShape, {
          depth: bladeDepth,
          bevelEnabled: true,
          bevelSegments: 5,
          steps: 2,
          bevelSize: 0.018,
          bevelThickness: 0.018,
        })
      )

      // Сужаем клинок по толщине ближе к острию относительно средней плоскости (реальный конус лезвия)
      const halfDepth = bladeDepth / 2
      const pos = bladeGeo.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i)
        const z = pos.getZ(i)
        if (x > 0.2) {
          const taper = Math.max(0.18, 1 - (x - 0.2) / 2.6)
          pos.setZ(i, halfDepth + (z - halfDepth) * taper)
        }
      }
      bladeGeo.computeVertexNormals()

      const bladeMesh = new THREE.Mesh(bladeGeo, mirrorSteelMat)
      bladeMesh.position.set(0, 0, zOffset - halfDepth)
      half.add(bladeMesh)

      // 2. Эргономичная изогнутая рукоять (3D-сплайн CatmullRomCurve3)
      const shankCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.12, 0.02 * dir, zOffset),
        new THREE.Vector3(-0.55, 0.14 * dir, zOffset),
        new THREE.Vector3(-1.05, (isUpper ? 0.24 : 0.34) * dir, zOffset),
        new THREE.Vector3(-1.42, (isUpper ? 0.28 : 0.44) * dir, zOffset),
      ])
      const shankGeo = trackGeo(
        new THREE.TubeGeometry(shankCurve, 32, 0.056, 16, false)
      )
      const shankMesh = new THREE.Mesh(shankGeo, brushedBronzeMat)
      half.add(shankMesh)

      // Утолщение-переход у осевого винта (пятка клинка)
      const pivotBoss = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.055, 32)),
        mirrorSteelMat
      )
      pivotBoss.rotation.x = Math.PI / 2
      pivotBoss.position.set(0, 0, zOffset)
      half.add(pivotBoss)

      // 3. Кольцо для пальца + внутренний силиконовый уплотнитель
      const ringCenter = new THREE.Vector3(
        isUpper ? -1.72 : -1.68,
        (isUpper ? 0.32 : 0.56) * dir,
        zOffset
      )
      const ringGroup = new THREE.Group()
      ringGroup.position.copy(ringCenter)
      ringGroup.rotation.z = isUpper ? 0.15 : -0.25

      const outerRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.32, 0.054, 28, 64)),
        brushedBronzeMat
      )
      outerRing.scale.set(1.12, 0.94, 1) // анатомический овал

      const rubberInsert = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.265, 0.026, 20, 48)),
        matteRubberMat
      )
      rubberInsert.scale.set(1.12, 0.94, 1)

      ringGroup.add(outerRing, rubberInsert)
      half.add(ringGroup)

      // 4. Фигурный упор для мизинца (Tang) на верхнем кольце
      if (isUpper) {
        const tangCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-2.04, 0.36, zOffset),
          new THREE.Vector3(-2.28, 0.46, zOffset),
          new THREE.Vector3(-2.46, 0.62, zOffset),
        ])
        const tangGeo = trackGeo(
          new THREE.TubeGeometry(tangCurve, 20, 0.032, 12, false)
        )
        const tangMesh = new THREE.Mesh(tangGeo, brushedBronzeMat)

        const tangTip = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.042, 16, 16)),
          brushedBronzeMat
        )
        tangTip.position.set(-2.46, 0.62, zOffset)
        half.add(tangMesh, tangTip)
      }

      // 5. Резиновый демпфер-ограничитель хода на нижней рукояти (плотная посадка без зазора)
      if (!isUpper) {
        const bumper = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.028, 0.036, 0.11, 16)),
          matteRubberMat
        )
        bumper.position.set(-1.34, -0.35, zOffset)
        bumper.rotation.z = -0.18
        half.add(bumper)
      }

      return half
    }

    const scissorsGroup = new THREE.Group()
    scissorsGroup.rotation.set(0.18, -0.25, -0.32)
    scene.add(scissorsGroup)

    const upperHalf = createProHalf(true)
    const lowerHalf = createProHalf(false)

    // 6. Детализированный центральный регулировочный винт (Tension Screw)
    const screwGroup = new THREE.Group()
    const screwCap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.145, 0.155, 0.04, 36)),
      brushedBronzeMat
    )
    screwCap.rotation.x = Math.PI / 2
    screwCap.position.z = 0.072

    const screwCore = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 32)),
      darkTitaniumMat
    )
    screwCore.rotation.x = Math.PI / 2
    screwCore.position.z = 0.076

    // Шлиц под отвертку на винте
    const screwSlot = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.16, 0.022, 0.02)),
      brushedBronzeMat
    )
    screwSlot.position.z = 0.098

    // Ответная 6-гранная гайка с обратной стороны
    const backNut = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 6)),
      darkTitaniumMat
    )
    backNut.rotation.x = Math.PI / 2
    backNut.position.z = -0.072

    screwGroup.add(screwCap, screwCore, screwSlot, backNut)
    scissorsGroup.add(upperHalf, lowerHalf, screwGroup)

    // Направленный свет для акцента на гранях клинка
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2)
    keyLight.position.set(4, 6, 7)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(0xc88a3b, 1.6)
    rimLight.position.set(-5, -3, 4)
    scene.add(rimLight)

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

    // Вращение пальцем / мышью с инерцией
    let isDragging = false
    let prevX = 0
    let prevY = 0
    let targetRotY = -0.25
    let targetRotX = 0.18

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true
      prevX = e.clientX
      prevY = e.clientY
    }
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return
      targetRotY += (e.clientX - prevX) * 0.012
      targetRotX += (e.clientY - prevY) * 0.012
      prevX = e.clientX
      prevY = e.clientY
    }
    const onPointerUp = () => {
      isDragging = false
    }

    const dom = renderer.domElement
    dom.style.display = "block"
    dom.style.width = "100%"
    dom.style.height = "100%"
    dom.addEventListener("pointerdown", onPointerDown)
    window.addEventListener("pointermove", onPointerMove)
    window.addEventListener("pointerup", onPointerUp)
    window.addEventListener("pointercancel", onPointerUp)

    const onResize = () => {
      if (!host) return
      const w = Math.max(host.clientWidth, 1)
      const h = Math.max(host.clientHeight, 1)
      const aspect = w / h
      camera.aspect = aspect
      updateCameraDistance(aspect)
      camera.updateProjectionMatrix()
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, w < 768 ? 1.5 : 2)
      )
      renderer.setSize(w, h)
      renderer.render(scene, camera)
    }
    window.addEventListener("resize", onResize)

    // Экономия GPU/батареи, когда Hero вне экрана или вкладка скрыта
    let isVisible = true
    let isPageHidden = document.hidden

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries[0]?.isIntersecting ?? true
            },
            { threshold: 0.02 }
          )
        : null
    if (observer && sectionRef.current) {
      observer.observe(sectionRef.current)
    }

    const onVisibilityChange = () => {
      isPageHidden = document.hidden
    }
    document.addEventListener("visibilitychange", onVisibilityChange)

    let animId = 0
    const clock = new THREE.Clock()

    // Начальный статичный кадр (раскрытие в анатомически верном направлении без перехлёста колец)
    const staticSnip = 0.2
    upperHalf.rotation.z = -staticSnip
    lowerHalf.rotation.z = staticSnip
    renderer.render(scene, camera)

    const animate = () => {
      animId = requestAnimationFrame(animate)
      if (!isVisible || isPageHidden) return

      const t = clock.getElapsedTime()

      if (!isDragging && !prefersReducedMotion) {
        targetRotY += 0.0045
      }

      scissorsGroup.rotation.y += (targetRotY - scissorsGroup.rotation.y) * 0.08
      scissorsGroup.rotation.x += (targetRotX - scissorsGroup.rotation.x) * 0.08

      // Плавный срез лезвиями: кольца расходятся в стороны, режущие кромки смыкаются навстречу
      const snip = prefersReducedMotion
        ? staticSnip
        : 0.16 + Math.sin(t * 1.3) * 0.11
      upperHalf.rotation.z = -snip
      lowerHalf.rotation.z = snip

      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(animId)
      observer?.disconnect()
      document.removeEventListener("visibilitychange", onVisibilityChange)
      window.removeEventListener("resize", onResize)
      dom.removeEventListener("pointerdown", onPointerDown)
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerup", onPointerUp)
      window.removeEventListener("pointercancel", onPointerUp)
      geometries.forEach((geo) => geo.dispose())
      materials.forEach((mat) => mat.dispose())
      envTarget.dispose()
      roomEnvironment.dispose()
      pmremGenerator.dispose()
      renderer.dispose()
      if (host.contains(dom)) host.removeChild(dom)
    }
  }, [isDark])

  return (
    <section
      id="top"
      ref={sectionRef}
      className="relative mx-auto flex min-h-[calc(100dvh-52px)] max-w-4xl flex-col justify-between px-4 pt-5 pb-24 sm:px-6 sm:pt-7 sm:pb-28"
    >
      {/* Верхняя техническая строка */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-[#57534E] dark:text-[#8A8A94]"
      >
        <span>МАРЬИНО · ЛЮБЛИНСКАЯ 102А</span>
        <span className="tabular-nums">10:00 — 22:00</span>
      </motion.div>

      {/* Центр: интерактивные 3D-ножницы (Offset Japanese Shear) */}
      <div className="relative my-auto flex flex-col items-center justify-center py-2">
        {webglFallback ? (
          <div className="flex h-[250px] w-full items-center justify-center sm:h-[320px]">
            <span className="font-mono text-xs uppercase tracking-[0.3em] text-[#78716C] dark:text-[#76767F]">
              БЕРКУТ · МАРЬИНО
            </span>
          </div>
        ) : (
          <div
            ref={canvasHostRef}
            role="img"
            aria-label="Интерактивная 3D-модель японских барберских ножниц"
            className="h-[250px] w-full cursor-grab select-none active:cursor-grabbing touch-pan-y sm:h-[320px]"
          />
        )}
        <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.22em] text-[#78716C] opacity-70 dark:text-[#76767F]">
          Покрути 3D-инструмент
        </span>
      </div>

      {/* Низ первого экрана: слоган и быстрый переход к прайсу */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.1 }}
        className="space-y-4"
      >
        <div>
          <h1 className="max-w-2xl text-2xl font-semibold leading-[1.15] tracking-tight text-[#18181B] dark:text-[#F4F4F5] sm:text-4xl">
            Место, где мужская стрижка возведена в искусство
          </h1>
          <p className="mt-2 max-w-md text-sm text-[#57534E] dark:text-[#A1A1AA]">
            Чёткая форма, моделирование бороды и опасное бритьё в Марьино. Без лишней суеты.
          </p>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onScrollToPrice}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#B5792E] px-5 text-sm font-medium text-[#FFFFFF] transition-transform hover:bg-[#A16A26] active:scale-[0.97] dark:bg-[#C88A3B] dark:text-[#0A0A0B] dark:hover:bg-[#D59748] touch-manipulation"
          >
            <span>Смотреть прайс</span>
            <ArrowDown className="h-4 w-4" />
          </button>
          <span className="font-mono text-[11px] text-[#78716C] dark:text-[#76767F]">
            или листай вниз
          </span>
        </div>
      </motion.div>
    </section>
  )
}
