# Create a Multi-Layer Office Campus Layout Using PDF Layers in TypeScript

This sample generates an **Office Campus Master Plan** PDF (landscape, 900 x 650) using the Syncfusion JavaScript PDF Library. Each category of site information lives on its own PDF layer (Optional Content Group), so it can be shown or hidden from the Layers panel of viewers such as Adobe Acrobat.

## Layer hierarchy

```
Office Campus Master Plan
├─ Property Boundary (locked)
├─ Architecture: Main Building, Conference Center, Cafeteria, Parking Garage
├─ Landscaping: Gardens, Trees, Water Features
├─ Utilities: Electrical Network, Water Supply, Fiber Network
├─ Security: CCTV Coverage, Access Gates, Emergency Exits
├─ Transportation Routes (radio group): Vehicle Routes, Bicycle Routes, Pedestrian Routes
├─ Survey Grid (hidden by default)
└─ Legend
```

## Features demonstrated

- `PdfLayerCollection`, `PdfLayer`, `PdfLayerGroup` (nested groups), `PdfLayerRadioGroup`
- Default visibility and layer locking
- Per-layer graphics via `layer.createGraphics(page)`
- `drawRectangle`, `drawEllipse`, `drawPolygon`, `drawLine`, `drawArc`, `drawBezier`, `drawPie`, `drawString`, with pens, brushes, dash styles, transparency and transforms

## Running

```
npm install
npm run start
```

## Resources

* [JavaScript PDF Library Demos](https://document.syncfusion.com/demos/pdf/javascript/#/tailwind3/pdf/default.html)
* [JavaScript PDF Library Documentation](https://help.syncfusion.com/document-processing/pdf/pdf-library/javascript/overview)
