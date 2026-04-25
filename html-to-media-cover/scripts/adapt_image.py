#!/usr/bin/env python3
"""
图片尺寸适配脚本

功能：
- 适配不同自媒体平台的封面尺寸
- 支持裁剪、填充、缩放三种模式
- 支持自定义尺寸

使用示例：
  python adapt_image.py --input-path ./input.png --platform xiaohongshu --output-path ./output.png --mode crop
"""

import argparse
import json
import os
import sys
from pathlib import Path
from typing import Dict, Any
from PIL import Image, ImageOps


# 平台尺寸规范
PLATFORM_SPECS = {
    "xiaohongshu": {"width": 1080, "height": 1440, "ratio": "3:4", "description": "小红书封面"},
    "wechat": {"width": 900, "height": 383, "ratio": "2.35:1", "description": "公众号首图"},
    "wechat-square": {"width": 500, "height": 500, "ratio": "1:1", "description": "公众号方图"},
    "douyin": {"width": 1080, "height": 1920, "ratio": "9:16", "description": "抖音封面"},
    "weibo": {"width": 570, "height": 570, "ratio": "1:1", "description": "微博配图"},
    "bilibili": {"width": 1920, "height": 1080, "ratio": "16:9", "description": "B站封面"},
    "zhihu": {"width": 1200, "height": 675, "ratio": "16:9", "description": "知乎封面"},
    "instagram": {"width": 1080, "height": 1080, "ratio": "1:1", "description": "Instagram"},
    "instagram-portrait": {"width": 1080, "height": 1350, "ratio": "4:5", "description": "Instagram竖版"},
}


def validate_path(path: str, must_exist: bool = True) -> Path:
    """验证并返回路径对象"""
    p = Path(path)
    if must_exist and not p.exists():
        raise FileNotFoundError(f"文件不存在: {path}")
    return p


def get_platform_spec(platform: str) -> Dict[str, Any]:
    """获取平台尺寸规范"""
    platform = platform.lower()
    if platform not in PLATFORM_SPECS:
        available = ", ".join(PLATFORM_SPECS.keys())
        raise ValueError(
            f"不支持的平台: {platform}\n"
            f"可用平台: {available}\n"
            f"或使用 --custom-width 和 --custom-height 指定自定义尺寸"
        )
    return PLATFORM_SPECS[platform]


def adapt_image_crop(
    input_path: Path,
    output_path: Path,
    target_width: int,
    target_height: int
) -> None:
    """
    裁剪模式：保留中心区域，裁剪到目标尺寸

    适用于：封面制作，需要保留主体内容
    """
    img = Image.open(input_path)
    img_width, img_height = img.size

    print(f"原图尺寸: {img_width}x{img_height}")
    print(f"目标尺寸: {target_width}x{target_height}")

    # 计算裁剪区域（居中裁剪）
    if img_width / img_height > target_width / target_height:
        # 原图更宽，裁剪左右
        new_width = int(img_height * target_width / target_height)
        left = (img_width - new_width) // 2
        top = 0
        right = left + new_width
        bottom = img_height
    else:
        # 原图更高，裁剪上下
        new_height = int(img_width * target_height / target_width)
        left = 0
        top = (img_height - new_height) // 2
        right = img_width
        bottom = top + new_height

    # 裁剪
    cropped = img.crop((left, top, right, bottom))

    # 缩放到目标尺寸
    result = cropped.resize((target_width, target_height), Image.LANCZOS)

    # 保存
    output_path.parent.mkdir(parents=True, exist_ok=True)
    result.save(output_path, quality=95, optimize=True)

    print(f"裁剪完成: {output_path}")


def adapt_image_fit(
    input_path: Path,
    output_path: Path,
    target_width: int,
    target_height: int,
    bg_color: str = "#FFFFFF"
) -> None:
    """
    填充模式：保持比例缩放，填充背景色

    适用于：完整内容展示，不想裁剪内容
    """
    img = Image.open(input_path)
    img_width, img_height = img.size

    print(f"原图尺寸: {img_width}x{img_height}")
    print(f"目标尺寸: {target_width}x{target_height}")
    print(f"背景颜色: {bg_color}")

    # 计算缩放比例
    width_ratio = target_width / img_width
    height_ratio = target_height / img_height
    ratio = min(width_ratio, height_ratio)

    # 缩放图片
    new_width = int(img_width * ratio)
    new_height = int(img_height * ratio)
    resized = img.resize((new_width, new_height), Image.LANCZOS)

    # 创建目标尺寸的背景
    bg = Image.new("RGB", (target_width, target_height), bg_color)

    # 居中粘贴
    paste_x = (target_width - new_width) // 2
    paste_y = (target_height - new_height) // 2
    bg.paste(resized, (paste_x, paste_y))

    # 保存
    output_path.parent.mkdir(parents=True, exist_ok=True)
    bg.save(output_path, quality=95, optimize=True)

    print(f"填充完成: {output_path}")


def adapt_image_stretch(
    input_path: Path,
    output_path: Path,
    target_width: int,
    target_height: int
) -> None:
    """
    缩放模式：直接缩放到目标尺寸（可能变形）

    适用于：背景图、不严格要求比例的场景
    """
    img = Image.open(input_path)
    img_width, img_height = img.size

    print(f"原图尺寸: {img_width}x{img_height}")
    print(f"目标尺寸: {target_width}x{target_height}")

    # 缩放到目标尺寸
    result = img.resize((target_width, target_height), Image.LANCZOS)

    # 保存
    output_path.parent.mkdir(parents=True, exist_ok=True)
    result.save(output_path, quality=95, optimize=True)

    print(f"缩放完成: {output_path}")


def adapt_image(
    input_path: str,
    output_path: str,
    platform: str = None,
    custom_width: int = None,
    custom_height: int = None,
    mode: str = "crop",
    bg_color: str = "#FFFFFF"
) -> None:
    """
    适配图片到目标尺寸

    Args:
        input_path: 输入图片路径
        output_path: 输出图片路径
        platform: 目标平台（如xiaohongshu、wechat等）
        custom_width: 自定义宽度
        custom_height: 自定义高度
        mode: 适配模式（crop/fit/stretch）
        bg_color: 填充模式的背景色

    Raises:
        FileNotFoundError: 输入文件不存在
        ValueError: 参数错误
    """
    input_path = validate_path(input_path, must_exist=True)
    output_path = validate_path(output_path, must_exist=False)

    # 确定目标尺寸
    if platform:
        spec = get_platform_spec(platform)
        target_width = spec["width"]
        target_height = spec["height"]
        print(f"目标平台: {spec['description']} ({spec['ratio']})")
    elif custom_width and custom_height:
        target_width = custom_width
        target_height = custom_height
        print(f"自定义尺寸: {custom_width}x{custom_height}")
    else:
        raise ValueError("必须指定 --platform 或同时指定 --custom-width 和 --custom-height")

    # 验证模式
    mode = mode.lower()
    if mode not in ["crop", "fit", "stretch"]:
        raise ValueError(f"不支持的适配模式: {mode}，支持的模式: crop, fit, stretch")

    # 执行适配
    if mode == "crop":
        adapt_image_crop(input_path, output_path, target_width, target_height)
    elif mode == "fit":
        adapt_image_fit(input_path, output_path, target_width, target_height, bg_color)
    elif mode == "stretch":
        adapt_image_stretch(input_path, output_path, target_width, target_height)

    # 输出文件信息
    file_size = output_path.stat().st_size / 1024  # KB
    print(f"文件大小: {file_size:.2f} KB")


def main():
    """命令行入口"""
    parser = argparse.ArgumentParser(
        description="适配图片到不同自媒体平台的封面尺寸",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
使用示例:
  # 使用预设平台尺寸
  python adapt_image.py --input-path ./image.png --platform xiaohongshu --output-path ./cover.png

  # 使用自定义尺寸
  python adapt_image.py --input-path ./image.png --custom-width 1080 --custom-height 1920 --output-path ./output.png

  # 使用填充模式（保留完整内容）
  python adapt_image.py --input-path ./image.png --platform wechat --output-path ./cover.png --mode fit

支持的预设平台:
  xiaohongshu      - 小红书封面 (1080x1440, 3:4)
  wechat           - 公众号首图 (900x383, 2.35:1)
  wechat-square    - 公众号方图 (500x500, 1:1)
  douyin           - 抖音封面 (1080x1920, 9:16)
  weibo            - 微博配图 (570x570, 1:1)
  bilibili         - B站封面 (1920x1080, 16:9)
  zhihu            - 知乎封面 (1200x675, 16:9)
  instagram        - Instagram (1080x1080, 1:1)
        """
    )

    parser.add_argument(
        "--input-path",
        required=True,
        help="输入图片路径"
    )
    parser.add_argument(
        "--output-path",
        required=True,
        help="输出图片路径"
    )
    parser.add_argument(
        "--platform",
        help="目标平台（xiaohongshu、wechat、douyin等）"
    )
    parser.add_argument(
        "--custom-width",
        type=int,
        help="自定义宽度（需与--custom-height同时使用）"
    )
    parser.add_argument(
        "--custom-height",
        type=int,
        help="自定义高度（需与--custom-width同时使用）"
    )
    parser.add_argument(
        "--mode",
        choices=["crop", "fit", "stretch"],
        default="crop",
        help="适配模式：crop=裁剪中心，fit=保持比例填充，stretch=直接缩放（默认: crop）"
    )
    parser.add_argument(
        "--bg-color",
        default="#FFFFFF",
        help="填充模式的背景色（默认: #FFFFFF）"
    )

    args = parser.parse_args()

    # 参数验证
    if not args.platform and (not args.custom_width or not args.custom_height):
        parser.error("必须指定 --platform 或同时指定 --custom-width 和 --custom-height")

    if args.platform and (args.custom_width or args.custom_height):
        parser.error("--platform 和 --custom-width/--custom-height 不能同时使用")

    try:
        adapt_image(
            input_path=args.input_path,
            output_path=args.output_path,
            platform=args.platform,
            custom_width=args.custom_width,
            custom_height=args.custom_height,
            mode=args.mode,
            bg_color=args.bg_color
        )
        sys.exit(0)
    except Exception as e:
        print(f"错误: {str(e)}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
