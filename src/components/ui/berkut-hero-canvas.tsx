"use client"

import { useEffect, useRef, useState } from "react"
import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"

interface BerkutHeroCanvasProps {
  isDark?: boolean
}

/** Тяжёлая часть героя (three.js + GLB). Грузится лениво, отдельным чанком. */
export function BerkutHeroCanvas({ isDark = true }: BerkutHeroCanvasProps) {
  const canvasHostRef = useRef<HTMLDivElement>(null)
  const isDarkRef = useRef(isDark)
  const materialsRef = useRef<{
    steel: THREE.MeshPhysicalMaterial | null
    bronze: THREE.MeshPhysicalMaterial | null
  }>({ steel: null, bronze: null })
  const [isLoaded, setIsLoaded] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)

  // Обновляем оттенки PBR-материалов мгновенно при смене темы, не перезапуская WebGL-сцену
  useEffect(() => {
    isDarkRef.current = isDark
    const { steel, bronze } = materialsRef.current
    if (steel) {
      steel.color.setHex(isDark ? 0xd8dce3 : 0x3f434d)
      steel.roughness = isDark ? 0.16 : 0.22
      steel.needsUpdate = true
    }
    if (bronze) {
      bronze.color.setHex(isDark ? 0xc88a3b : 0xb5792e)
      bronze.needsUpdate = true
    }
  }, [isDark])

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

    const loader = new GLTFLoader()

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
        const darkNow = isDarkRef.current
        const steelMat = new THREE.MeshPhysicalMaterial({
          color: darkNow ? 0xd8dce3 : 0x3f434d,
          metalness: 0.96,
          roughness: darkNow ? 0.16 : 0.22,
          clearcoat: 0.45,
          clearcoatRoughness: 0.12,
          envMapIntensity: 1.4,
          side: THREE.DoubleSide,
        })
        const bronzeMat = new THREE.MeshPhysicalMaterial({
          color: darkNow ? 0xc88a3b : 0xb5792e,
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
          materialsRef.current = { steel: steelMat, bronze: bronzeMat }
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
      materialsRef.current = { steel: null, bronze: null }
      loadedGeos.forEach((g) => g.dispose())
      loadedMats.forEach((m) => m.dispose())
      roomEnvironment.dispose()
      envTarget.dispose()
      pmremGenerator.dispose()
      renderer.dispose()
    }
  }, [])


  if (loadFailed) {
    return (
      <div className="flex h-[270px] w-full items-center justify-center sm:h-[340px]">
        <span className="font-mono text-xs uppercase tracking-[0.3em] text-black/45 dark:text-white/45">
          БЕРКУТ · МАРЬИНО
        </span>
      </div>
    )
  }

  return (
    <>
      <div
        ref={canvasHostRef}
        role="img"
        aria-label="Интерактивная 3D-модель барберских ножниц"
        className={`h-[270px] w-full cursor-grab select-none active:cursor-grabbing touch-pan-y transition-opacity duration-700 sm:h-[340px] ${
          isLoaded ? "opacity-100" : "opacity-0"
        }`}
      />
      <span className="mt-1 text-center font-mono text-[9px] uppercase tracking-[0.22em] text-black/35 dark:text-white/35">
        {isLoaded ? (
          <>
            <span className="hidden [@media(pointer:coarse)]:inline">
              Покрутите 3D-модель пальцем
            </span>
            <span className="inline [@media(pointer:coarse)]:hidden">
              Покрутите 3D-модель мышью или пальцем
            </span>
          </>
        ) : (
          "Загрузка 3D-сцены..."
        )}
      </span>
    </>
  )
}
