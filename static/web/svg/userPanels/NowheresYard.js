// panelInitPreSocket() and passenger/coach yard path helpers are loaded from NPF.js.

function arrDep1NorthPath()
{
	executePathArray(["TO506.N"]);
}

function arrDep1SouthPath()
{	
	executePathArray(["TO495.R"]);
}

function pfeNorthPath()
{
	executePathArray(["TO503.N", "TO512.N"]);
}

function pfeSouthPath()
{	
	executePathArray(["TO478.N", "TO495.N", "TO496.N"]);
}

function arrDep2NorthPath()
{
	executePathArray(["TO503.N", "TO512.R"]);
}

function arrDep2SouthPath()
{
	executePathArray(["TO478.R", "TO495.N", "TO496.N"]);
}

function arrDep3NorthPath()
{
	executePathArray(["TO503.R", "TO502.N"]);
}

function arrDep3SouthPath()
{
    executePathArray(["TO495.N", "TO496.R", "TO497.N"]);
}

function arrDep4NorthPath()
{
	executePathArray(["TO503.R", "TO502.R", "TO501.N"]);
}

function arrDep4SouthPath()
{
	executePathArray(["TO495.N", "TO496.R", "TO497.R", "TO498A.N"]);
}

function pwrReadyNorthPath()
{
    executePathArray(["TO503.R", "TO502.R", "TO501.R", "TO500.N"]);
}

function pwrReadySouthPath()
{	
	executePathArray(["TO476.R"]);
}

function powerReadyFuelLeadPath()
{
    if(getTurnoutState("TO498B") == 'R')
		addTurnoutStateChangeRequest("TO498B", 'N');
	else
    {
        addTurnoutStateChangeRequest("TO495", 'N');
        addTurnoutStateChangeRequest("TO496", 'R');
        addTurnoutStateChangeRequest("TO497", 'R');
        addTurnoutStateChangeRequest("TO498A", 'R');
    }
    
    executePanelStateChangeRequests();
}

function cabooseTrkNorthPath()
{
	executePathArray(["TO503.R", "TO502.R", "TO501.R", "TO500.R", "TO499.N"]);
}

function cabooseTrkSouthPath()
{	
	executePathArray(["TO476.N"]);
}

function classLeadPath()
{
	executePathArray(["TO503.R", "TO502.R", "TO501.R", "TO500.R", "TO499.R", "TO490.N"]);
}

function class1Path()
{
	executePathArray(["TO489.R", "TO488.N", "TO485.R", "TO484.R"]);
}

function class2Path()
{    	
	executePathArray(["TO489.R", "TO488.N", "TO485.R", "TO484.N"]);
}

function class3Path()
{
	executePathArray(["TO489.R", "TO488.N", "TO485.N"]);
}

function class4Path()
{
	executePathArray(["TO489.R", "TO488.R"]);
}

function class5Path()
{    	
	executePathArray(["TO489.N", "TO487.N"]);
}

function class6Path()
{
	executePathArray(["TO489.N", "TO487.R", "TO486.N"]);
}

function class7Path()
{
	executePathArray(["TO489.N", "TO487.R", "TO486.R"]);
}

function drillLeadPath()
{
	executePathArray(["TO504A.T"]);
}

function classRunaroundNorthPath()
{
	executePathArray(["TO504B.R"]);
}

function classRunaroundSouthPath()
{
    executePathArray(["TO491.N", "TO490.R"]);
}

function runoffSpurPath()
{
	executePathArray(["TO491.R", "TO490.R"]);
}

function fuel1Path()
{	
	executePathArray(["TO466.R"]);
}

function fuel2NorthPath()
{
	executePathArray(["TO466.N", "TO465.N"]);
}

function fuel2SouthPath()
{
	executePathArray(["TO483.N", "TO463B.R"]);
}

function fuel3NorthPath()
{
	executePathArray(["TO466.N", "TO465.R"]);
}

function fuel3SouthPath()
{
	executePathArray(["TO483.R"]);
}

function engine1Path()
{
    executePathArray(["TO482.R", "TO479.R"]);
}

function engine2Path()
{
    executePathArray(["TO482.R", "TO479.N"]);
}

function engine3Path()
{
	executePathArray(["TO482.N", "TO480.R"]);
}

function engine4Path()
{
	executePathArray(["TO482.N", "TO480.N"]);
}

function sandUnloadPath()
{
	executePathArray(["TO463A.R", "TO481.R"]);
}

function fuelUnloadPath()
{
	executePathArray(["TO463A.R", "TO481.N"]);
}
