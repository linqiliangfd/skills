#!/usr/bin/env python3
"""
HTML转长图脚本

功能：
- 使用Playwright渲染HTML为高清图片
- 支持自定义宽度和缩放比例
- 自动处理HTML中的样式和资源

使用示例：
  python html_to_image.py --html-path ./input.html --output-path ./output.png --width 1080 --scale 2.0
"""

import argparse
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, Error as PlaywrightError


def validate_path(path: str, must_exist: bool = True) -> Path:
    """验证并返回路径对象"""
    p = Path(path)
    if must_exist and not p.exists():
        raise FileNotFoundError(f"文件不存在: {path}")
    return p


def convert_html_to_image(
    html_path: str,
    output_path: str,
    width: int = 1080,
    scale: float = 2.0
) -> None:
    """
    将HTML文件转换为图片

    Args:
        html_path: HTML文件路径
        output_path: 输出图片路径
        width: 视口宽度（默认1080）
        scale: 缩放比例（默认2.0，值越大越清晰）

    Raises:
        FileNotFoundError: HTML文件不存在
        PlaywrightError: Playwright渲染失败
        Exception: 其他错误
    """
    html_path = validate_path(html_path, must_exist=True)
    output_path = validate_path(output_path, must_exist=False)

    # 确保输出目录存在
    output_path.parent.mkdir(parents=True, exist_ok=True)

    print(f"正在转换: {html_path}")
    print(f"输出路径: {output_path}")
    print(f"宽度: {width}px, 缩放: {scale}x")

    try:
        with sync_playwright() as p:
            # 启动浏览器（使用headless模式）
            browser = p.chromium.launch(headless=True)
            page = browser.new_page()

            # 设置视口大小
            viewport_height = 1080  # 初始高度，会自动调整
            page.set_viewport_size({"width": width, "height": viewport_height})

            # 加载HTML文件
            file_url = f"file://{html_path.absolute()}"
            page.goto(file_url, wait_until="networkidle")

            # 获取页面实际高度
            content_height = page.evaluate("() => document.body.scrollHeight")
            print(f"页面内容高度: {content_height}px")

            # 调整视口高度以适应内容
            page.set_viewport_size({"width": width, "height": content_height})

            # 截图保存
            page.screenshot(
                path=str(output_path),
                full_page=True,
                scale=scale
            )

            browser.close()
            print(f"转换成功: {output_path}")

            # 输出文件信息
            file_size = output_path.stat().st_size / 1024  # KB
            print(f"文件大小: {file_size:.2f} KB")

    except PlaywrightError as e:
        raise Exception(f"Playwright渲染失败: {str(e)}") from e
    except Exception as e:
        raise Exception(f"转换过程中发生错误: {str(e)}") from e


def main():
    """命令行入口"""
    parser = argparse.ArgumentParser(
        description="将HTML文件转换为高清长图",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
使用示例:
  python html_to_image.py --html-path ./input.html --output-path ./output.png
  python html_to_image.py --html-path ./input.html --output-path ./output.png --width 1080 --scale 2.0
        """
    )

    parser.add_argument(
        "--html-path",
        required=True,
        help="HTML文件路径"
    )
    parser.add_argument(
        "--output-path",
        required=True,
        help="输出图片路径（支持.png, .jpg等格式）"
    )
    parser.add_argument(
        "--width",
        type=int,
        default=1080,
        help="视口宽度（默认: 1080）"
    )
    parser.add_argument(
        "--scale",
        type=float,
        default=2.0,
        help="缩放比例（默认: 2.0，值越大越清晰，但文件体积越大）"
    )

    args = parser.parse_args()

    try:
        convert_html_to_image(
            html_path=args.html_path,
            output_path=args.output_path,
            width=args.width,
            scale=args.scale
        )
        sys.exit(0)
    except Exception as e:
        print(f"错误: {str(e)}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
