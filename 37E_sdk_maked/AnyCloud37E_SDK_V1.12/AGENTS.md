# AnyCloud37E SDK V1.12 — Agent 说明

本文件给后续 agent 用。先读它，再改代码或发起编译。人类向的长文已经在同目录，不要再抄一遍。

| 文档 | 何时读 |
|------|--------|
| `QuickStartGuide.md` | 官方三步：依赖、`./auto_build.sh`、烧录产物 |
| `SDK使用指南.md` | 主机依赖、工具链、Ubuntu 22.04 的 `dtc`/`yylloc`、`libmpfr.so.4` |
| `编译流程说明.md` | `auto_build.sh` 各阶段、镜像种类、失败时停在哪一步 |
| `config.mk` | 当前板级选型，改配置先改这里 |

本机路径：`/workspace/37E_sdk_maked/AnyCloud37E_SDK_V1.12`。文档里出现的 `/home/xsl/...`、`/home/xiongshilu/...` 是原打包机器的路径，在这台云主机上不存在。

## 这套树是什么

AnyCloud37E SDK 是 AK37E（当前配置芯片型号 AK3760E）的嵌入式 Linux 软件包。内核是 Linux 4.4.192，工具链是 uClibc 的 `arm-anykav500-linux-uclibcgnueabi-gcc 4.9.4`（CPU `arm926ej-s`，soft-float）。

包名里的「已编译」指中间件动态库和一部分外设 `.ko` 已经打好。`image/` 目前是空的，没有现成的 `uImage`、`u-boot.bin`、`root.sqsh4`。内核源码和 U-Boot 源码已经解压在 `os/kernel`、`os/uboot`，`auto_build.sh` 里再解压 `linux.tar.gz` / `uboot.tar.gz` 的步骤是注释掉的。

不要把旁边的 `/workspace/37E_drivers` 当成这份 SDK 的源码树。

| 树 | 内容 |
|----|------|
| 本目录 | 可出烧录镜像的 Linux SDK：内核、U-Boot、预编译 KO、`platform` 中间件、rootfs |
| `/workspace/37E_drivers/linux_driver` | Linux 驱动源码包，和本 SDK 的 `os/driver/external/*.ko` 是同一类驱动的源码侧 |
| `/workspace/37E_drivers/rtos_driver` | RTOS 驱动。GT911 触摸读坐标在 `rtos_driver/.../ts/device/ts_gt911/ts_gt911.c`。本 SDK 的 Linux 触摸 KO 是 `ts_icn85xx.ko`，没有 GT911 |

## 目录

```
auto_build.sh          一键：内核 → U-Boot → 汇总 KO → make_image.sh → 拷到 tools/burntool
make_image.sh          解包 rootfs、装库和 sample、装 KO、打文件系统镜像
config.mk              板级：芯片、Flash、内存、屏、WiFi、Sensor
rules.mk               交叉编译前缀。脚本用 awk 原样读取，不会展开 Make 变量
os/build_kernel.sh     defconfig、dtbs、modules、uImage；-i 安装，-c 删 os/bd
os/build_uboot.sh      按 config.mk 改 ak_board.h 再编译；-i 安装，-c 清理
os/kernel              Linux 4.4.192。入口 defconfig：arch/arm/configs/anycloud_ak37e_mini_defconfig
os/uboot               U-Boot。板级头文件 include/configs/ak_board.h 会被脚本 sed
os/driver/external     预编译 KO 与 os/driver/external/sample 驱动示例
os/driver/internal     内核 modules_install 之后才会出现
os/bd                  内核 out-of-tree 输出，编译后才有
platform/include       中间件头文件 ak_vi.h、ak_venc.h 等
platform/lib           已编译的 libplat_*.so、libmpi_*.so、libakmedia.so
platform/sample        应用示例。编哪些由 platform/sample/config.mk 的 = y 决定
rootfs                 rootfs.tar.gz、resource、打包脚本。运行时树要等 extract.sh
image                  烧录镜像输出目录，当前为空
tools/arm-anykav500-linux-uclibcgnueabi   本包自带的交叉工具链
tools/burntool、uart_burntool、envtool    烧录与环境变量工具
```

设备树在 `os/kernel/arch/arm/boot/dts/`。AK3760E 板级文件名以 `EVB_CBDM_AK3760E_` 开头，公共节点在 `anycloud_ak37e.dtsi`、`anycloud_ak37e_pinctrl.dtsi`。

## 当前板级

`config.mk` 现在是：

| 变量 | 值 |
|------|----|
| `CHIP_SERIES` | `AK37E` |
| `CHIP_TYPE` | `AK3760E` |
| `FLASH_TYPE` | `NOR` |
| `DRAM` | `64M` |
| `SCREEN_TYPE` | `RGB` |
| `SPI_BUS_WIDTH` | `4x` |
| `WIFI_TYPE` | `atbm6031` |
| `SENSOR_TYPE` | `0` |

`platform/sample/config.mk` 里 `ISPSDK=n`、`VPSS=n`。视频采集走 `ak_vi` 和预编译的 `ak_image_capture.ko`，不要在这份配置里找用户态 ISP SDK。

改 `config.mk` 之后：动到 U-Boot 相关项要重编 U-Boot；动 WiFi、屏、Flash、Sensor 至少要重跑 `make_image.sh`。`build_uboot.sh` 会改 `os/uboot/include/configs/ak_board.h`，不要只手改头文件又跑一遍脚本，脚本会覆盖。

## 编译前必须改的路径

`rules.mk` 里的 `CROSS_PATH` / `CROSS_COMPILE` 仍指向 `/home/xiongshilu/work/37E/...`。不改的话，`build_kernel.sh`、`build_uboot.sh`、`make_image.sh` 会去找不存在的 gcc。

本机工具链就在包内，已经用下面这条命令跑通 `gcc -v`（gcc 4.9.4）。把 `rules.mk` 改成字面路径，前缀必须以 `-` 结尾，不要写 `$(CROSS_PATH)`：

```makefile
CROSS_PATH      ?= /workspace/37E_sdk_maked/AnyCloud37E_SDK_V1.12/tools/arm-anykav500-linux-uclibcgnueabi/usr
CROSS_COMPILE    ?= /workspace/37E_sdk_maked/AnyCloud37E_SDK_V1.12/tools/arm-anykav500-linux-uclibcgnueabi/usr/bin/arm-anykav500-linux-uclibcgnueabi-
```

`cc1` 依赖工具链自带的 `libmpfr.so.4`。走 `auto_build.sh` 或 include 了 `rules.mk` 的 Makefile 会设置 `LD_LIBRARY_PATH`。手工调用 gcc 时要自己带上：

```bash
export LD_LIBRARY_PATH=/workspace/37E_sdk_maked/AnyCloud37E_SDK_V1.12/tools/arm-anykav500-linux-uclibcgnueabi/lib:$LD_LIBRARY_PATH
```

## 怎么编

在 SDK 根目录：

```bash
./auto_build.sh
```

顺序是 `os/build_kernel.sh`、`build_kernel.sh -i`、`build_uboot.sh`、`build_uboot.sh -i`、把 `os/driver` 拷到 `rootfs/ko`、`make_image.sh`、再把 `image/` 拷到 `tools/burntool`。内核或 U-Boot 失败会直接退出，不会继续做文件系统。

NOR 配置下 `image/` 预期有：

| 文件 | 含义 |
|------|------|
| `uImage` | 内核 |
| `u-boot.bin` | U-Boot |
| `*.dtb` | 设备树 |
| `root.sqsh4` | 只读根文件系统 |
| `usr.sqsh4` | 挂到 `/usr` |
| `usr.jffs2` | 可写配置，运行时挂到 `etc/config` |

只编应用示例时，先改好 `rules.mk`，再在 `platform/sample` 里 `make`。开关在 `platform/sample/config.mk`。驱动示例在 `os/driver/external/sample`（GPIO、PWM、RTC、触摸、马达等），由 `make_image.sh` 的 `build_drv_sample` 编进 rootfs。

## 已知环境点

- `os/kernel/scripts/dtc/dtc-lexer.l` 第 41 行已经是 `extern YYLTYPE yylloc;`。这是为了 Ubuntu 22.04 上 Bison 3.8 能链过内核自带的 dtc。不要再解压 `os/linux.tar.gz` 覆盖 `os/kernel`，否则补丁没了，还要按 `SDK使用指南.md` 第 2.1.1 节重做。
- `rootfs/mkfs.jffs2` 是 32 位程序。做 `usr.jffs2` 需要主机上的 `zlib1g:i386` 和 `liblzo2-2:i386`。
- 全量 `./auto_build.sh` 会编译内核和 U-Boot，耗时长，还会写 `os/bd`、`image/`、`rootfs/ko`、`tools/burntool`。没有人要求出镜像时，不要主动跑完整构建。
- 预编译 KO 里和视频、I2C 直接相关的是 `os/driver/external/ak_image_capture.ko`、`ak_i2c.ko`、`ak_fb.ko`。它们是二进制，改行为要去 `/workspace/37E_drivers/linux_driver` 的对应源码，而不是在 `.ko` 上打补丁。

## 不要做的事

- 不要把 `37E_sdk_maked` 里的分卷、`*.tar.gz`、`*.tar.bz2`、工具链、`os/kernel`、`os/uboot` 提交进 git。体量是数百 MB 到 1 GB 以上。
- 不要假设 `image/` 里已经有可烧录文件。
- 不要用通用 `arm-linux-gnueabihf-gcc` 替换这条 uClibc 工具链。
- 查 I2C 时序、GT911 坐标读法时，Linux 预编译 KO 里没有这些 C 源码；RTOS 实现在 `/workspace/37E_drivers/rtos_driver`。
