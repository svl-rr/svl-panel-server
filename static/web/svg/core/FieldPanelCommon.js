function setSensorState(sensorID, sensorState)
{
    if(sensorState == undefined)
		return;

	var strokeColor = (sensorState == JMRI_SENSOR_ACTIVE) ? "red" : "white";

	// Search for any blocks with this as a class name component.
	var elements = svgDocument.getElementsByClassName(sensorID);
	for (var i = 0; i < elements.length; i++) {
		var element = elements[i];

		// Require the "sensor" class on this element.
		if (element.classList.contains("sensor")) {
			setStyleSubAttribute(element, "stroke", strokeColor);
		}
	}

	if (sensorID.indexOf("LS") == 0) {
		// like "block123"
		sensorID = sensorID.replace("LS", "block");
	}
	if (typeof DEBUG !== "undefined" && DEBUG) {
		console.log("Trying sensorID ", sensorID, "as a class name");
	}

	// Some block segments may be identified by class name.
	// This is because some panels have multi-segment blocks.
	var blockPaths = svgDocument.getElementsByClassName(sensorID);
	for (var i = 0; i < blockPaths.length; i++) {
		setStyleSubAttribute(blockPaths[i], "stroke", strokeColor);
	}

	// Search for any blocks with this as the ID.
	if (typeof DEBUG !== "undefined" && DEBUG) {
		console.log("Trying", sensorID, "as an element ID");
	}
	var blockElement = svgDocument.getElementById(sensorID);

	if (blockElement == null) {
		return;
	}

	setStyleSubAttribute(blockElement, "stroke", strokeColor);
}