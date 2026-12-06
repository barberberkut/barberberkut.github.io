"use client"

import { useEffect, useRef, useState } from "react"
import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js"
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
  const canvasHostRef = useRef<HTMLDivElement>(null)
  const [isLoaded, setIsLoaded] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)

  useEffect(() => {
    const host = canvasHostRef.current
    if (!host) return

    let disposed = false
    setIsLoaded(false)
    setLoadFailed(false)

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
      setLoadFailed(true)
      return
    }

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(
      35,
      initWidth / initHeight,
      0.1,
      100
    )
    camera.position.set(0, 0, 5.2)

    renderer.setSize(initWidth, initHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.35
    host.appendChild(renderer.domElement)

    // Студийная карта отражений для дорогого блеска металла и текстур
    const pmremGenerator = new THREE.PMREMGenerator(renderer)
    const roomEnvironment = new RoomEnvironment()
    const envTarget = pmremGenerator.fromScene(roomEnvironment, 0.04)
    scene.environment = envTarget.texture

    // Ключевой и контровой бронзовый свет
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.6)
    keyLight.position.set(4, 6, 6)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(0xc88a3b, 2.0)
    rimLight.position.set(-5, -3, 4)
    scene.add(rimLight)

    const pivotGroup = new THREE.Group()
    scene.add(pivotGroup)

    // Поддержка обычных и сжатых (Draco) .glb моделей
    const dracoLoader = new DRACOLoader()
    dracoLoader.setDecoderPath(
      "https://www.gstatic.com/draco/versioned/decoders/1.5.7/"
    )

    const loader = new GLTFLoader()
    loader.setDRACOLoader(dracoLoader)

    let mixer: THREE.AnimationMixer | null = null
    const loadedGeos: THREE.BufferGeometry[] = []
    const loadedMats = new Set<THREE.Material>()

    loader.load(
      `${import.meta.env.BASE_URL}arena.glb`,
      (gltf) => {
        if (disposed) {
          gltf.scene.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const mesh = child as THREE.Mesh
              mesh.geometry?.dispose()
              if (Array.isArray(mesh.material)) {
                mesh.material.forEach((m) => m.dispose())
              } else {
                mesh.material?.dispose()
              }
            }
          })
          return
        }

        const model = gltf.scene

        // Автоматическое центрирование и идеальный масштаб под экран телефона
        const box = new THREE.Box3().setFromObject(model)
        const center = box.getCenter(new THREE.Vector3())
        const size = box.getSize(new THREE.Vector3())
        const maxDim = Math.max(size.x, size.y, size.z, 0.001)
        const scale = 2.9 / maxDim

        model.scale.setScalar(scale)
        model.position.sub(center.multiplyScalar(scale))

        // Включаем корректные отражения; если в GLB только базовый белый материал без текстур —
        // назначаем физически корректные PBR-материалы (сталь, бронза, матовый силикон) по узлам модели
        const steelMat = new THREE.MeshPhysicalMaterial({
          color: isDark ? 0xd8dce3 : 0x3f434d,
          metalness: 0.96,
          roughness: isDark ? 0.16 : 0.22,
          clearcoat: 0.45,
          clearcoatRoughness: 0.12,
          envMapIntensity: 1.4,
          side: THREE.DoubleSide,
        })
        const bronzeMat = new THREE.MeshPhysicalMaterial({
          color: isDark ? 0xc88a3b : 0xb5792e,
          metalness: 0.92,
          roughness: 0.24,
          clearcoat: 0.25,
          envMapIntensity: 1.4,
          side: THREE.DoubleSide,
        })
        const rubberMat = new THREE.MeshStandardMaterial({
          color: 0x16161a,
          metalness: 0.08,
          roughness: 0.85,
          envMapIntensity: 0.7,
          side: THREE.DoubleSide,
        })
        let usedCustomPbr = false

        model.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh
            if (mesh.geometry) loadedGeos.push(mesh.geometry)

            const srcMat = Array.isArray(mesh.material)
              ? mesh.material[0]
              : mesh.material
            const isDefaultPlaceholder =
              srcMat instanceof THREE.MeshStandardMaterial &&
              !srcMat.map &&
              !srcMat.normalMap &&
              !srcMat.metalnessMap &&
              srcMat.metalness === 0 &&
              srcMat.color.getHex() === 0xffffff

            if (Array.isArray(mesh.material)) {
              mesh.material.forEach((m) => loadedMats.add(m))
            } else if (mesh.material) {
              loadedMats.add(mesh.material)
            }

            if (isDefaultPlaceholder) {
              usedCustomPbr = true
              const nodeName = `${mesh.parent?.name ?? ""} ${mesh.name}`.toLowerCase()
              if (nodeName.includes("padding") || nodeName.includes("damper")) {
                mesh.material = rubberMat
              } else if (nodeName.includes("screw") || nodeName.includes("handle")) {
                mesh.material = bronzeMat
              } else {
                mesh.material = steelMat
              }
            } else if (mesh.material && "envMapIntensity" in mesh.material) {
              (mesh.material as THREE.MeshStandardMaterial).envMapIntensity = 1.4
            }
          }
        })

        if (usedCustomPbr) {
          loadedMats.add(steelMat)
          loadedMats.add(bronzeMat)
          loadedMats.add(rubberMat)
        } else {
          steelMat.dispose()
          bronzeMat.dispose()
          rubberMat.dispose()
        }

        pivotGroup.add(model)

        // Если внутри .glb модели зашита встроенная анимация — запускаем её
        if (gltf.animations && gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(model)
          gltf.animations.forEach((clip) => {
            mixer?.clipAction(clip).play()
          })
        }

        setIsLoaded(true)
      },
      undefined,
      (error) => {
        if (!disposed) {
          console.error("Ошибка загрузки 3D-модели:", error)
          setLoadFailed(true)
        }
      }
    )

    // Плавное вращение пальцем/мышью с инерцией
    let isDragging = false
    let prevX = 0
    let prevY = 0
    let targetRotY = -0.35
    let targetRotX = 0.15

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
      if (!host || disposed) return
      const w = Math.max(host.clientWidth, 1)
      const h = Math.max(host.clientHeight, 1)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener("resize", onResize)

    let animId = 0
    const clock = new THREE.Clock()
    let elapsed = 0

    const animate = () => {
      animId = requestAnimationFrame(animate)
      const delta = Math.min(clock.getDelta(), 0.05)
      elapsed += delta

      if (mixer) mixer.update(delta)

      if (!isDragging) {
        targetRotY += 0.005
      }

      pivotGroup.rotation.y += (targetRotY - pivotGroup.rotation.y) * 0.08
      pivotGroup.rotation.x += (targetRotX - pivotGroup.rotation.x) * 0.08
      pivotGroup.position.y = Math.sin(elapsed * 1.3) * 0.06

      renderer.render(scene, camera)
    }
    animate()

    return () => {
      disposed = true
      cancelAnimationFrame(animId)
      window.removeEventListener("resize", onResize)
      dom.removeEventListener("pointerdown", onPointerDown)
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerup", onPointerUp)
      window.removeEventListener("pointercancel", onPointerUp)
      if (host.contains(dom)) host.removeChild(dom)
      mixer?.stopAllAction()
      loadedGeos.forEach((g) => g.dispose())
      loadedMats.forEach((m) => m.dispose())
      dracoLoader.dispose()
      roomEnvironment.dispose()
      envTarget.dispose()
      pmremGenerator.dispose()
      renderer.dispose()
    }
  }, [isDark])

  return (
    <section
      id="top"
      className="relative mx-auto flex min-h-[calc(100dvh-52px)] max-w-4xl flex-col justify-between px-4 pt-4 pb-24 sm:px-6 sm:pb-28"
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-black/50 dark:text-white/50"
      >
        <span>МАРЬИНО · ЛЮБЛИНСКАЯ 102А</span>
        <span>10:00 — 22:00</span>
      </motion.div>

      <div className="relative my-auto flex flex-col items-center justify-center">
        {loadFailed ? (
          <div className="flex h-[270px] w-full items-center justify-center sm:h-[340px]">
            <span className="font-mono text-xs uppercase tracking-[0.3em] text-black/45 dark:text-white/45">
              БЕРКУТ · МАРЬИНО
            </span>
          </div>
        ) : (
          <>
            <div
              ref={canvasHostRef}
              role="img"
              aria-label="Интерактивная 3D-модель барберских ножниц"
              className={`h-[270px] w-full cursor-grab select-none active:cursor-grabbing touch-pan-y transition-opacity duration-700 sm:h-[340px] ${
                isLoaded ? "opacity-100" : "opacity-0"
              }`}
            />
            <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.22em] text-black/35 dark:text-white/35">
              {isLoaded ? "Покрути 3D-модель пальцем" : "Загрузка 3D-сцены..."}
            </span>
          </>
        )}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.1 }}
        className="space-y-4"
      >
        <div>
          <h1 className="max-w-2xl text-2xl font-semibold leading-[1.15] tracking-tight sm:text-4xl">
            Место, где мужская стрижка возведена в искусство
          </h1>
          <p className="mt-2 max-w-md text-sm text-black/60 dark:text-white/60">
            Чёткая форма, моделирование бороды и опасное бритьё в Марьино. Без лишней суеты.
          </p>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onScrollToPrice}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#B5792E] px-5 text-sm font-medium text-white transition-transform active:scale-[0.97] dark:bg-[#C88A3B] dark:text-[#0A0A0B] touch-manipulation"
          >
            <span>Смотреть прайс</span>
            <ArrowDown className="h-4 w-4" />
          </button>
          <span className="font-mono text-[11px] text-black/45 dark:text-white/45">
            или листай вниз
          </span>
        </div>
      </motion.div>
    </section>
  )
}
